class ImageProcessor {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.originalImageData = null;
        this.currentImage = null;
        this.brightness = 0;
        this.contrast = 0;
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('imageUpload').addEventListener('change', (e) => {
            this.loadImage(e.target.files[0]);
        });

        document.getElementById('loadSample').addEventListener('click', () => {
            this.createSampleImage();
        });

        document.getElementById('original').addEventListener('click', () => this.applyFilter('original'));
        document.getElementById('grayscale').addEventListener('click', () => this.applyFilter('grayscale'));
        document.getElementById('sepia').addEventListener('click', () => this.applyFilter('sepia'));
        document.getElementById('invert').addEventListener('click', () => this.applyFilter('invert'));
        document.getElementById('blur').addEventListener('click', () => this.applyFilter('blur'));
        document.getElementById('sharpen').addEventListener('click', () => this.applyFilter('sharpen'));
        document.getElementById('edge').addEventListener('click', () => this.applyFilter('edge'));
        document.getElementById('pixelate').addEventListener('click', () => this.applyFilter('pixelate'));

        document.getElementById('brightness').addEventListener('input', (e) => {
            this.brightness = parseInt(e.target.value);
            document.getElementById('brightnessValue').textContent = this.brightness;
            this.applyAdjustments();
        });

        document.getElementById('contrast').addEventListener('input', (e) => {
            this.contrast = parseInt(e.target.value);
            document.getElementById('contrastValue').textContent = this.contrast;
            this.applyAdjustments();
        });

        document.getElementById('download').addEventListener('click', () => {
            this.downloadImage();
        });
    }

    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.currentImage = img;
                this.displayImage(img);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    createSampleImage() {
        // 创建一个渐变示例图像
        this.canvas.width = 800;
        this.canvas.height = 600;

        // 创建渐变背景
        const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(0.5, '#764ba2');
        gradient.addColorStop(1, '#f093fb');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 添加一些图形
        for (let i = 0; i < 20; i++) {
            this.ctx.fillStyle = `hsla(${Math.random() * 360}, 70%, 60%, 0.6)`;
            this.ctx.beginPath();
            this.ctx.arc(
                Math.random() * this.canvas.width,
                Math.random() * this.canvas.height,
                Math.random() * 50 + 20,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }

        // 添加文字
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 48px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('Canvas 图像处理', this.canvas.width / 2, this.canvas.height / 2);

        this.originalImageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    }

    displayImage(img) {
        const maxWidth = 1200;
        const maxHeight = 800;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
            height = (maxWidth / width) * height;
            width = maxWidth;
        }
        if (height > maxHeight) {
            width = (maxHeight / height) * width;
            height = maxHeight;
        }

        this.canvas.width = width;
        this.canvas.height = height;
        this.ctx.drawImage(img, 0, 0, width, height);
        this.originalImageData = this.ctx.getImageData(0, 0, width, height);
    }

    applyFilter(filterName) {
        if (!this.originalImageData) return;

        let imageData = new ImageData(
            new Uint8ClampedArray(this.originalImageData.data),
            this.originalImageData.width,
            this.originalImageData.height
        );

        switch (filterName) {
            case 'original':
                this.brightness = 0;
                this.contrast = 0;
                document.getElementById('brightness').value = 0;
                document.getElementById('contrast').value = 0;
                document.getElementById('brightnessValue').textContent = 0;
                document.getElementById('contrastValue').textContent = 0;
                imageData = this.originalImageData;
                break;
            case 'grayscale':
                imageData = this.grayscaleFilter(imageData);
                break;
            case 'sepia':
                imageData = this.sepiaFilter(imageData);
                break;
            case 'invert':
                imageData = this.invertFilter(imageData);
                break;
            case 'blur':
                imageData = this.blurFilter(imageData);
                break;
            case 'sharpen':
                imageData = this.sharpenFilter(imageData);
                break;
            case 'edge':
                imageData = this.edgeDetection(imageData);
                break;
            case 'pixelate':
                imageData = this.pixelateFilter(imageData);
                break;
        }

        this.ctx.putImageData(imageData, 0, 0);
    }

    applyAdjustments() {
        if (!this.originalImageData) return;

        let imageData = new ImageData(
            new Uint8ClampedArray(this.originalImageData.data),
            this.originalImageData.width,
            this.originalImageData.height
        );

        const data = imageData.data;
        const factor = (259 * (this.contrast + 255)) / (255 * (259 - this.contrast));

        for (let i = 0; i < data.length; i += 4) {
            // 亮度调整
            data[i] += this.brightness;
            data[i + 1] += this.brightness;
            data[i + 2] += this.brightness;

            // 对比度调整
            data[i] = factor * (data[i] - 128) + 128;
            data[i + 1] = factor * (data[i + 1] - 128) + 128;
            data[i + 2] = factor * (data[i + 2] - 128) + 128;
        }

        this.ctx.putImageData(imageData, 0, 0);
    }

    grayscaleFilter(imageData) {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            data[i] = data[i + 1] = data[i + 2] = gray;
        }
        return imageData;
    }

    sepiaFilter(imageData) {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
            data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
            data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
        }
        return imageData;
    }

    invertFilter(imageData) {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = 255 - data[i];
            data[i + 1] = 255 - data[i + 1];
            data[i + 2] = 255 - data[i + 2];
        }
        return imageData;
    }

    blurFilter(imageData) {
        const kernel = [
            1/9, 1/9, 1/9,
            1/9, 1/9, 1/9,
            1/9, 1/9, 1/9
        ];
        return this.convolveFilter(imageData, kernel);
    }

    sharpenFilter(imageData) {
        const kernel = [
            0, -1, 0,
            -1, 5, -1,
            0, -1, 0
        ];
        return this.convolveFilter(imageData, kernel);
    }

    edgeDetection(imageData) {
        const kernel = [
            -1, -1, -1,
            -1,  8, -1,
            -1, -1, -1
        ];
        return this.convolveFilter(imageData, kernel);
    }

    pixelateFilter(imageData) {
        const pixelSize = 10;
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;

        for (let y = 0; y < height; y += pixelSize) {
            for (let x = 0; x < width; x += pixelSize) {
                const i = (y * width + x) * 4;
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                for (let py = 0; py < pixelSize && y + py < height; py++) {
                    for (let px = 0; px < pixelSize && x + px < width; px++) {
                        const pi = ((y + py) * width + (x + px)) * 4;
                        data[pi] = r;
                        data[pi + 1] = g;
                        data[pi + 2] = b;
                    }
                }
            }
        }

        return imageData;
    }

    convolveFilter(imageData, kernel) {
        const src = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const output = new Uint8ClampedArray(src);

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                let r = 0, g = 0, b = 0;

                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const i = ((y + ky) * width + (x + kx)) * 4;
                        const k = kernel[(ky + 1) * 3 + (kx + 1)];
                        r += src[i] * k;
                        g += src[i + 1] * k;
                        b += src[i + 2] * k;
                    }
                }

                const i = (y * width + x) * 4;
                output[i] = Math.max(0, Math.min(255, r));
                output[i + 1] = Math.max(0, Math.min(255, g));
                output[i + 2] = Math.max(0, Math.min(255, b));
            }
        }

        return new ImageData(output, width, height);
    }

    downloadImage() {
        const link = document.createElement('a');
        link.download = 'processed-image.png';
        link.href = this.canvas.toDataURL();
        link.click();
    }
}

// 初始化
const canvas = document.getElementById('imageCanvas');
const processor = new ImageProcessor(canvas);
processor.createSampleImage();

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('画布', `${canvas.width}×${canvas.height}`);
    perfPanel.setStat('亮度', processor.brightness);
    perfPanel.setStat('对比度', processor.contrast);
}, 1000);
