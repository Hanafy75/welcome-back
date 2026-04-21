const { Jimp } = require('jimp');
const fs = require('fs');

async function processImage(filename) {
    if (!fs.existsSync(filename)) {
        console.log("Skipping " + filename + " (not found)");
        return;
    }
    try {
        const image = await Jimp.read(filename);
        const { width, height, data } = image.bitmap;

        for (let i = 0; i < data.length; i += 4) {
            const red = data[i];
            const green = data[i + 1];
            const blue = data[i + 2];

            // If it's a white or almost-white pixel
            if (red > 230 && green > 230 && blue > 230) {
                if (red > 245 && green > 245 && blue > 245) {
                    // Very white → fully transparent
                    data[i + 3] = 0;
                } else {
                    // Semi-transparent for blending edges
                    const dist = ((255 - red) + (255 - green) + (255 - blue)) / 3;
                    data[i + 3] = Math.max(0, Math.floor((dist / 25) * 255));
                }
            }
        }

        await image.write(filename);
        console.log("Processed " + filename);
    } catch (e) {
        console.error("Error processing " + filename, e.message || e);
    }
}

async function run() {
    for (let i = 1; i <= 7; i++) {
        await processImage(`digital-flower-${i}.png`);
    }
    await processImage('tulip-bouquet.png');
}

run();
