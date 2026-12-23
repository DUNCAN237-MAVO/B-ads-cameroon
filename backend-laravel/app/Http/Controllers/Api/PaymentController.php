<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Payment;
use App\Services\MomoConfigurationException;
use App\Services\MomoProviderException;
use App\Services\MomoSandboxClient;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use UnexpectedValueException;

class PaymentController extends Controller
{
    public function momo(Request $request, MomoSandboxClient $momo): JsonResponse
    {
        abort_unless($request->user()->role === 'advertiser', 403, 'Advertiser access is required.');

        $validated = $request->validate([
            'campaign_id' => ['required', 'integer'],
            'amount' => ['required', 'integer', 'in:5000,10000,20000'],
            'phone_number' => ['required', 'string', 'max:24'],
            'idempotency_key' => ['required', 'uuid'],
        ]);
        $ownerId = $request->user()->id;
        $campaign = Campaign::query()
            ->whereKey($validated['campaign_id'])
            ->where('owner_id', $ownerId)
            ->first();

        if (!$campaign) {
            return response()->json(['message' => 'Campaign not found.'], 404);
        }
        if ((int) $validated['amount'] !== (int) $campaign->budget) {
            return response()->json(['message' => 'Payment amount must match the campaign budget.'], 422);
        }

        $existing = Payment::query()->where('idempotency_key', $validated['idempotency_key'])->first();
        if ($existing) {
            if (
                (int) $existing->owner_id !== (int) $ownerId ||
                (int) $existing->campaign_id !== (int) $campaign->id ||
                $existing->amount !== (int) $validated['amount']
            ) {
                return response()->json(['message' => 'This payment request key has already been used.'], 409);
            }

            return response()->json($this->paymentResponse($existing));
        }

        try {
            $momo->assertConfigured();
        } catch (MomoConfigurationException $exception) {
            return response()->json([
                'message' => 'MTN MoMo sandbox is not configured. Check the Laravel environment setup.',
            ], 503);
        }

        $phoneNumber = $this->cameroonMomoNumber($validated['phone_number']);
        $payment = Payment::query()->create([
            'owner_id' => $ownerId,
            'campaign_id' => $campaign->id,
            'amount' => (int) $validated['amount'],
            'phone_number' => $phoneNumber,
            'provider' => 'MTN_MOMO_SANDBOX',
            'status' => 'REQUESTING',
            'reference_id' => (string) Str::uuid(),
            'idempotency_key' => $validated['idempotency_key'],
        ]);

        try {
            $momo->requestToPay($payment);
            $payment->forceFill(['status' => 'PENDING'])->save();
            return response()->json($this->paymentResponse($payment), 202);
        } catch (ConnectionException $exception) {
            return $this->markUnknown($payment);
        } catch (RequestException $exception) {
            if ($exception->response->serverError()) {
                return $this->markUnknown($payment);
            }
            $payment->forceFill([
                'status' => 'FAILED',
                'failure_reason' => 'MTN sandbox rejected the request (HTTP '.$exception->response->status().').',
            ])->save();
            Log::warning('MTN MoMo sandbox rejected a payment request.', [
                'payment_id' => $payment->id,
                'http_status' => $exception->response->status(),
            ]);
            return response()->json([
                'message' => 'MTN MoMo sandbox rejected the payment request.',
                'payment' => $this->paymentResponse($payment),
            ], 502);
        } catch (MomoProviderException $exception) {
            $payment->forceFill([
                'status' => 'FAILED',
                'failure_reason' => 'MTN sandbox returned an invalid response.',
            ])->save();
            Log::warning('MTN MoMo sandbox returned an invalid payment response.', [
                'payment_id' => $payment->id,
            ]);
            return response()->json([
                'message' => 'MTN MoMo sandbox returned an invalid response.',
                'payment' => $this->paymentResponse($payment),
            ], 502);
        }
    }

    public function status(Request $request, Payment $payment, MomoSandboxClient $momo): JsonResponse
    {
        if ($payment->owner_id !== $request->user()->id) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }
        if (in_array($payment->status, ['PAID', 'FAILED'], true)) {
            return response()->json($this->paymentResponse($payment));
        }

        try {
            $providerStatus = $momo->transactionStatus($payment);
        } catch (MomoConfigurationException $exception) {
            return response()->json(['message' => 'MTN MoMo sandbox is not configured.'], 503);
        } catch (ConnectionException | RequestException $exception) {
            Log::warning('Could not retrieve MTN MoMo sandbox payment status.', [
                'payment_id' => $payment->id,
                'exception' => $exception::class,
            ]);
            return response()->json(['message' => 'Could not retrieve payment status. Retry the status check.'], 502);
        } catch (UnexpectedValueException $exception) {
            Log::warning('MTN MoMo returned an invalid payment status.', ['payment_id' => $payment->id]);
            return response()->json(['message' => 'MTN MoMo returned an invalid payment status.'], 502);
        } catch (MomoProviderException $exception) {
            Log::warning('MTN MoMo returned an invalid payment response.', ['payment_id' => $payment->id]);
            return response()->json(['message' => 'MTN MoMo returned an invalid payment status.'], 502);
        }

        $status = match ($providerStatus) {
            'SUCCESS', 'SUCCESSFUL' => 'PAID',
            'FAILED', 'REJECTED', 'CANCELLED' => 'FAILED',
            default => 'PENDING',
        };
        $payment->forceFill(['status' => $status])->save();

        return response()->json($this->paymentResponse($payment));
    }

    private function cameroonMomoNumber(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone);
        if (!is_string($digits)) {
            throw ValidationException::withMessages(['phone_number' => 'Enter a valid Cameroon MTN number.']);
        }
        if (preg_match('/^6[0-9]{8}$/', $digits)) {
            $digits = '237'.$digits;
        }
        if (!preg_match('/^2376[0-9]{8}$/', $digits)) {
            throw ValidationException::withMessages(['phone_number' => 'Enter a valid Cameroon MTN number, for example +237 6XX XXX XXX.']);
        }

        return $digits;
    }

    private function markUnknown(Payment $payment): JsonResponse
    {
        $payment->forceFill(['status' => 'UNKNOWN'])->save();
        Log::warning('MTN MoMo response was not confirmed; payment status remains unknown.', [
            'payment_id' => $payment->id,
        ]);

        return response()->json([
            ...$this->paymentResponse($payment),
            'message' => 'The provider response was not confirmed. Check this payment status before retrying.',
        ], 202);
    }

    private function paymentResponse(Payment $payment): array
    {
        $message = match ($payment->status) {
            'PENDING', 'REQUESTING' => 'Sandbox request submitted. Approve it on your phone; no live money is involved.',
            'PAID' => 'Sandbox payment confirmed. No live money was charged.',
            'FAILED' => 'Sandbox payment failed. No live money was charged.',
            default => 'Payment status is not confirmed. Check status before retrying.',
        };

        return [
            'id' => $payment->id,
            'campaignId' => $payment->campaign_id,
            'amount' => $payment->amount,
            'currency' => 'FCFA',
            'provider' => $payment->provider,
            'status' => $payment->status,
            'sandboxReference' => $payment->reference_id,
            'message' => $message,
        ];
    }
}
