#!/usr/bin/env python3
"""
QR Code Generator for Embassy Visitor Cards
Generates QR codes for visitor cards numbered 1-200
"""

import qrcode
import os
from pathlib import Path

def generate_visitor_qr_codes():
    """Generate QR codes for all visitor cards (1-200)"""
    
    # Create output directory
    output_dir = Path('visitor_cards_qr')
    output_dir.mkdir(exist_ok=True)
    
    print("Generating QR codes for visitor cards 1-200...")
    
    # Generate QR codes for cards 1-200
    for i in range(1, 201):
        # Create QR code instance
        qr = qrcode.QRCode(
            version=1,  # Smallest version that fits
            error_correction=qrcode.constants.ERROR_CORRECT_L,  # ~7% correction
            box_size=10,  # Size of each box in pixels
            border=4,  # Minimum border size
        )
        
        # Add card number as data
        qr.add_data(str(i))
        qr.make(fit=True)
        
        # Create image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Save with zero-padded filename
        filename = output_dir / f'card_{i:03d}.png'
        img.save(filename)
        
        if i % 50 == 0:
            print(f"Generated {i} QR codes...")
    
    print(f"\n✓ Successfully generated 200 QR codes in '{output_dir}/' directory")
    print(f"\nNext steps:")
    print(f"1. Review the QR codes in the '{output_dir}' folder")
    print(f"2. Print them (recommended size: 2cm x 2cm minimum)")
    print(f"3. Attach to corresponding visitor cards")
    print(f"4. Test scanning with the tablet before deployment")

if __name__ == "__main__":
    try:
        generate_visitor_qr_codes()
    except ImportError:
        print("Error: qrcode library not found")
        print("Please install it using: pip install qrcode[pil]")
    except Exception as e:
        print(f"Error generating QR codes: {e}")
