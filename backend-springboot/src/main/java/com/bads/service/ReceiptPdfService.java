package com.bads.service;

import com.bads.model.Payment;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Service;

@Service
public class ReceiptPdfService {
    public byte[] create(Payment payment) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A5);
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                writeLine(content, 48, 360, 20, true, "B-ADS CAMEROON");
                writeLine(content, 48, 330, 16, true, "MTN MoMo Payment Receipt");
                writeLine(content, 48, 292, 12, false, "Transaction ID: " + safe(payment.getTransactionId()));
                writeLine(content, 48, 270, 12, false, "Amount: " + payment.getAmount() + " FCFA");
                writeLine(content, 48, 248, 12, false, "Plan / item: " + safe(payment.getProductName()));
                writeLine(content, 48, 226, 12, false, "Date: " + DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm 'WAT'")
                    .withZone(ZoneId.of("Africa/Douala")).format(payment.getCreatedAt()));
                writeLine(content, 48, 204, 12, false, "Status: Confirmed in MTN MoMo sandbox");
                writeLine(content, 48, 165, 10, false, "Sandbox receipt only. No real money was charged.");
                writeLine(content, 48, 145, 10, false, "Every Business, Every Customer, One Platform.");
            }
            document.save(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("Could not generate the sandbox payment receipt.", exception);
        }
    }

    private void writeLine(PDPageContentStream content, float x, float y, int size, boolean bold, String text) throws IOException {
        content.beginText();
        content.setFont(new PDType1Font(bold ? Standard14Fonts.FontName.HELVETICA_BOLD : Standard14Fonts.FontName.HELVETICA), size);
        content.newLineAtOffset(x, y);
        content.showText(text);
        content.endText();
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "Not available" : value.replaceAll("[^\\x20-\\x7E]", "?");
    }
}
