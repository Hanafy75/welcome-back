const { Jimp } = require('jimp');
const fs = require('fs');

async function makeTransparent(inputFile, outputFile) {
    if (!fs.existsSync(inputFile)) {
        console.error("Missing file:", inputFile);
        return;
    }
    console.log("Processing", inputFile);
    try {
        const image = await Jimp.read(inputFile);
        const w = image.bitmap.width;
        const h = image.bitmap.height;
        const data = image.bitmap.data;
        
        let bgR = data[0];
        let bgG = data[1];
        let bgB = data[2];

        // We use a broader tolerance because jpeg block artifacts create slight variations
        const tolerance = 25; 

        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i+1];
            let b = data[i+2];

            if (Math.abs(r - bgR) <= tolerance &&
                Math.abs(g - bgG) <= tolerance &&
                Math.abs(b - bgB) <= tolerance) {
                // Set alpha to 0 meaning fully transparent
                data[i+3] = 0;
            }
        }

        await image.write(outputFile);
        console.log("Saved", outputFile);
    } catch (e) {
        console.error("Error on", inputFile, e);
    }
}

async function run() {
    await makeTransparent('i_want_this_202604211655.png', 'envelope-closed-transparent.png');
    await makeTransparent('Paper_placed_exactly_202604211803.jpeg', 'envelope-open-transparent.png');
}

run();
