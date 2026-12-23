<?php

namespace App\Services;

use App\Models\Payment;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use UnexpectedValueException;

class MomoSandboxClient
{
    public function __construct(private readonly MomoTokenCache $tokenCache) {}

    public function assertConfigured(): void
    {
        if (config('services.momo.environment') !== 'sandbox') {
            throw new MomoConfigurationException('B-ADS payments are restricted to the MTN sandbox.');
        }

        foreach (['subscription_key', 'api_user', 'api_key'] as $name) {
            $value = config("services.momo.{$name}");
            if (!is_string($value) || trim($value) === '') {
                throw new MomoConfigurationException('MTN MoMo sandbox credentials are incomplete.');
            }
        }
    }

    public function requestToPay(Payment $payment): void
    {
        $this->assertConfigured();
        $headers = [
            'X-Reference-Id' => $payment->reference_id,
            'X-Target-Environment' => 'sandbox',
            'Ocp-Apim-Subscription-Key' => (string) config('services.momo.subscription_key'),
        ];
        $callbackUrl = config('services.momo.callback_url');
        if (is_string($callbackUrl) && $callbackUrl !== '') {
            $headers['X-Callback-Url'] = $callbackUrl;
        }

        Http::acceptJson()
            ->withToken($this->accessToken())
            ->withHeaders($headers)
            ->timeout(20)
            ->post(rtrim((string) config('services.momo.base_url'), '/').'/collection/v1_0/requesttopay', [
                'amount' => (string) $payment->amount,
                'currency' => 'XAF',
                'externalId' => 'BADS-PAY-'.$payment->id,
                'payer' => [
                    'partyIdType' => 'MSISDN',
                    'partyId' => $payment->phone_number,
                ],
                'payerMessage' => 'B-ADS Cameroon campaign',
                'payeeNote' => 'B-ADS Cameroon campaign',
            ])
            ->throw();
    }

    public function transactionStatus(Payment $payment): string
    {
        $this->assertConfigured();
        $response = Http::acceptJson()
            ->withToken($this->accessToken())
            ->withHeaders([
                'X-Target-Environment' => 'sandbox',
                'Ocp-Apim-Subscription-Key' => (string) config('services.momo.subscription_key'),
            ])
            ->timeout(15)
            ->get(
                rtrim((string) config('services.momo.base_url'), '/')
                .'/collection/v1_0/requesttopay/'.rawurlencode($payment->reference_id)
            );
        $response->throw();
        $status = $response->json('status');
        if (!is_string($status) || $status === '') {
            throw new MomoProviderException('MTN returned an invalid transaction status.');
        }

        return strtoupper($status);
    }

    private function accessToken(): string
    {
        $this->assertConfigured();
        $cacheKey = 'bads:cameroon:momo:token:'.substr(
            hash('sha256', (string) config('services.momo.api_user')),
            0,
            16
        );

        if ($this->tokenCache->isConfigured()) {
            try {
                $cached = $this->tokenCache->get($cacheKey);
                if ($cached !== null && $cached !== '') return $cached;
            } catch (MomoTokenCacheException | UnexpectedValueException $exception) {
                Log::warning('Redis token cache read failed; requesting a fresh MTN token.', [
                    'exception' => $exception::class,
                ]);
            }
        }

        $response = Http::acceptJson()
            ->withBasicAuth(
                (string) config('services.momo.api_user'),
                (string) config('services.momo.api_key')
            )
            ->withHeaders([
                'Ocp-Apim-Subscription-Key' => (string) config('services.momo.subscription_key'),
            ])
            ->timeout(15)
            ->post(rtrim((string) config('services.momo.base_url'), '/').'/collection/token/');
        $response->throw();
        $token = $response->json('access_token');
        $expiresIn = $response->json('expires_in');
        if (!is_string($token) || $token === '') {
            throw new MomoProviderException('MTN did not return an access token.');
        }

        if ($this->tokenCache->isConfigured()) {
            try {
                $this->tokenCache->set($cacheKey, $token, max(60, (int) $expiresIn - 60));
            } catch (MomoTokenCacheException | UnexpectedValueException $exception) {
                Log::warning('Redis token cache write failed; continuing without cached token.', [
                    'exception' => $exception::class,
                ]);
            }
        }

        return $token;
    }
}
