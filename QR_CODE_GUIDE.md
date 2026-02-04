# QR Code Generation Guide

## Overview
The visitor registration system now supports QR code scanning for quick visitor number entry. Each visitor card (1-200) should have a QR code containing just the card number.

## How It Works
1. When checking in a visitor, click "📷 Scan QR Code" button
2. Point the tablet camera at the visitor's card QR code
3. The system automatically reads the visitor number and closes the scanner
4. Continue filling in the remaining visitor information

## Generating QR Codes for Visitor Cards

### Option 1: Online QR Code Generator (Quick Start)
1. Visit a QR code generator like:
   - https://www.qr-code-generator.com
   - https://qr.io
   - https://www.qrcode-monkey.com

2. For each card number (1-200):
   - Enter just the number (e.g., "1", "2", "3"... "200")
   - Generate as TEXT QR code (not URL)
   - Download as PNG or SVG
   - Print and attach to corresponding card

### Option 2: Bulk Generation with Python Script
Create a Python script to generate all 200 QR codes at once:

```python
import qrcode
import os

# Create output directory
os.makedirs('visitor_cards_qr', exist_ok=True)

# Generate QR codes for cards 1-200
for i in range(1, 201):
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(str(i))
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    img.save(f'visitor_cards_qr/card_{i:03d}.png')

print("Generated 200 QR codes in visitor_cards_qr/ directory")
```

Install required library: `pip install qrcode[pil]`

Run: `python generate_qr_codes.py`

### Option 3: Google Sheets + Apps Script
1. Create a Google Sheet with numbers 1-200 in column A
2. In column B, use formula: `=IMAGE("https://chart.googleapis.com/chart?chs=200x200&cht=qr&chl="&A1)`
3. Print the sheet with QR codes
4. Cut out and attach to cards

## Printing Tips
- Print QR codes at least 2cm x 2cm for reliable scanning
- Use high-quality paper or laminate for durability
- Ensure good contrast (black QR on white background)
- Test each QR code with the scanner before deployment

## Card Format Recommendation
```
┌─────────────────────────┐
│   EMBASSY OF DRC CONGO  │
│                         │
│   VISITOR CARD          │
│                         │
│   [QR CODE]    #001     │
│                         │
│   Name: ____________    │
│   Date: ____________    │
└─────────────────────────┘
```

## Troubleshooting
- **Camera not working**: Ensure browser has camera permissions
- **QR code not scanning**: Check lighting and QR code quality
- **Wrong number detected**: Verify QR code contains only the number (1-200)
- **Camera access denied**: User must allow camera permissions in browser settings

## Browser Compatibility
The QR scanner works on modern browsers with camera support:
- ✅ Chrome/Edge (Android, Windows, macOS)
- ✅ Safari (iOS, iPadOS, macOS)
- ✅ Firefox (Android, Windows, macOS)

## Security Note
QR codes only contain the visitor card number (1-200). No personal information is stored in the QR codes.
