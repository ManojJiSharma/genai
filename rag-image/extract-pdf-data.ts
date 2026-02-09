import { PDFParse } from 'pdf-parse';
import fs from 'node:fs';
import path from 'node:path';

async function run() {
  let pdfBuffer = fs.readFileSync('documents/pdf/guide.pdf');

  const parser = new PDFParse({ data: pdfBuffer });
  const result = await parser.getText();

  // Extract text
  fs.writeFileSync(
    'output/text/text.txt',
    result.text,
    'utf8'
  );
  
  console.log("Extracted Text successfully!!");

  // Extract images
  const images = await parser.getImage();
  
  // Create output/images directory if it doesn't exist
  const imagesDir = 'output/images';
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  // Save each image
  if (images && images.total > 0) {
    let imageCounter = 1;
    
    // Loop through each page
    images.pages.forEach((page: any) => {
      // Loop through images in each page
      page.images.forEach((image: any) => {
        if (image.data) {
          // Convert the data object to a Buffer
          const buffer = Buffer.from(Object.values(image.data));
          
          const extension = image.format || 'png';
          const imagePath = path.join(imagesDir, `image_${imageCounter}.${extension}`);
          fs.writeFileSync(imagePath, buffer);
          console.log(`Saved: ${imagePath} (${buffer.length} bytes)`);
          imageCounter++;
        }
      });
    });
    
    console.log(`\nExtracted ${imageCounter - 1} image(s) successfully!!`);
  } else {
    console.log("No images found in the PDF.");
  }
}

run();