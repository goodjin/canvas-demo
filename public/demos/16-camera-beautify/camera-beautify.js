/**
 * 实时摄像头美化增强器
 * Real-time Camera Beautification & Enhancement Engine
 */

class CameraBeautifier {
    constructor() {
        this.video = document.getElementById('videoInput');
        this.canvas = document.getElementById('outputCanvas');
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        
        this.stream = null;
        this.animationId = null;
        this.isProcessing = true;
        
        // 性能统计
        this.fps = 0;
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.processingTime = 0;
        
        // 美化参数
        this.params = {
            // 基础
            brightness: 15,
            contrast: 20,
            saturation: 15,
            temperature: 5,
            
            // 细节
            sharpen: 40,
            detail: 30,
            clarity: 25,
            
            // 光线
            softLight: 20,
            shadowLift: 30,
            highlightSoft: 25,
            hdr: 20,
            
            // 皮肤
            smoothSkin: 40,
            whitening: 15,
            rosy: 10,
            
            // 降噪
            denoise: 30,
            colorNoise: 25
        };
        
        this.setupControls();
        this.setupButtons();
    }
    
    setupControls() {
        // 绑定所有滑块
        Object.keys(this.params).forEach(key => {
            const slider = document.getElementById(key);
            const display = document.getElementById(`${key}-val`);
            
            if (slider && display) {
                slider.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    this.params[key] = value;
                    display.textContent = value;
                });
            }
        });
    }
    
    setupButtons() {
        document.getElementById('startCamera').addEventListener('click', () => this.startCamera());
        document.getElementById('stopCamera').addEventListener('click', () => this.stopCamera());
        document.getElementById('snapshot').addEventListener('click', () => this.takeSnapshot());
        document.getElementById('toggleProcessing').addEventListener('click', () => {
            this.isProcessing = !this.isProcessing;
            document.getElementById('status').textContent = this.isProcessing ? '处理中' : '已暂停';
        });
    }
    
    async startCamera() {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                },
                audio: false
            });
            
            this.video.srcObject = this.stream;
            
            this.video.addEventListener('loadedmetadata', () => {
                this.canvas.width = this.video.videoWidth;
                this.canvas.height = this.video.videoHeight;
                
                document.getElementById('resolution').textContent = 
                    `${this.canvas.width}x${this.canvas.height}`;
                
                this.startProcessing();
                
                document.getElementById('startCamera').disabled = true;
                document.getElementById('stopCamera').disabled = false;
                document.getElementById('status').textContent = '运行中';
            });
            
        } catch (error) {
            console.error('无法访问摄像头:', error);
            alert('无法访问摄像头，请检查权限设置');
        }
    }
    
    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        document.getElementById('startCamera').disabled = false;
        document.getElementById('stopCamera').disabled = true;
        document.getElementById('status').textContent = '已停止';
    }
    
    startProcessing() {
        const processFrame = () => {
            const startTime = performance.now();
            
            // 绘制原始帧
            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
            
            if (this.isProcessing) {
                // 获取图像数据
                const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
                
                // 应用美化效果
                this.applyBeautification(imageData);
                
                // 写回 Canvas
                this.ctx.putImageData(imageData, 0, 0);
            }
            
            // 性能统计
            this.processingTime = performance.now() - startTime;
            this.updateStats();
            
            this.animationId = requestAnimationFrame(processFrame);
        };
        
        processFrame();
    }
    
    applyBeautification(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        
        // 创建临时缓冲区
        const tempData = new Uint8ClampedArray(data);
        
        // 1. 降噪处理
        if (this.params.denoise > 0 || this.params.colorNoise > 0) {
            this.applyDenoise(tempData, width, height);
        }
        
        // 2. 皮肤平滑（磨皮）
        if (this.params.smoothSkin > 0) {
            this.applySkinSmoothing(tempData, width, height);
        }
        
        // 3. 细节增强
        if (this.params.sharpen > 0 || this.params.detail > 0 || this.params.clarity > 0) {
            this.applyDetailEnhancement(tempData, width, height);
        }
        
        // 4. 光线优化和色彩调整
        for (let i = 0; i < data.length; i += 4) {
            let r = tempData[i];
            let g = tempData[i + 1];
            let b = tempData[i + 2];
            
            // 亮度计算
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            
            // 阴影提亮
            if (this.params.shadowLift > 0 && luminance < 100) {
                const lift = this.params.shadowLift / 100 * (1 - luminance / 100);
                r += lift * 30;
                g += lift * 30;
                b += lift * 30;
            }
            
            // 高光柔化
            if (this.params.highlightSoft > 0 && luminance > 180) {
                const soft = this.params.highlightSoft / 100 * (luminance - 180) / 75;
                r -= soft * 20;
                g -= soft * 20;
                b -= soft * 20;
            }
            
            // HDR 效果
            if (this.params.hdr > 0) {
                const hdrStrength = this.params.hdr / 100;
                const midpoint = 128;
                const diff = luminance - midpoint;
                const compression = 1 - Math.abs(diff) / 255 * 0.3;
                r = midpoint + (r - midpoint) * (1 - hdrStrength * (1 - compression));
                g = midpoint + (g - midpoint) * (1 - hdrStrength * (1 - compression));
                b = midpoint + (b - midpoint) * (1 - hdrStrength * (1 - compression));
            }
            
            // 柔光效果
            if (this.params.softLight > 0) {
                const softStrength = this.params.softLight / 100;
                const softFactor = 0.9 + Math.cos(luminance / 255 * Math.PI) * 0.1;
                r = r * (1 - softStrength * 0.1) + 255 * softStrength * 0.1 * softFactor;
                g = g * (1 - softStrength * 0.1) + 255 * softStrength * 0.1 * softFactor;
                b = b * (1 - softStrength * 0.1) + 255 * softStrength * 0.1 * softFactor;
            }
            
            // 美白
            if (this.params.whitening > 0) {
                const whiteningStrength = this.params.whitening / 100 * 0.3;
                r += whiteningStrength * (255 - r);
                g += whiteningStrength * (255 - g);
                b += whiteningStrength * (255 - b);
            }
            
            // 红润度
            if (this.params.rosy > 0) {
                const rosyStrength = this.params.rosy / 100;
                r += rosyStrength * 15;
                g += rosyStrength * 5;
            }
            
            // 色温调整
            if (this.params.temperature !== 0) {
                const temp = this.params.temperature / 50;
                r += temp * 20;
                b -= temp * 20;
            }
            
            // 饱和度
            if (this.params.saturation !== 0) {
                const satFactor = 1 + this.params.saturation / 100;
                const gray = 0.299 * r + 0.587 * g + 0.114 * b;
                r = gray + (r - gray) * satFactor;
                g = gray + (g - gray) * satFactor;
                b = gray + (b - gray) * satFactor;
            }
            
            // 对比度
            if (this.params.contrast !== 0) {
                const contrast = 1 + this.params.contrast / 100;
                r = ((r / 255 - 0.5) * contrast + 0.5) * 255;
                g = ((g / 255 - 0.5) * contrast + 0.5) * 255;
                b = ((b / 255 - 0.5) * contrast + 0.5) * 255;
            }
            
            // 亮度
            if (this.params.brightness !== 0) {
                const bright = this.params.brightness * 2;
                r += bright;
                g += bright;
                b += bright;
            }
            
            // 限制范围
            data[i] = Math.max(0, Math.min(255, r));
            data[i + 1] = Math.max(0, Math.min(255, g));
            data[i + 2] = Math.max(0, Math.min(255, b));
        }
    }
    
    applyDenoise(data, width, height) {
        const tempData = new Uint8ClampedArray(data);
        const strength = this.params.denoise / 100;
        const colorStrength = this.params.colorNoise / 100;
        
        // 简单的均值滤波降噪
        const radius = 1;
        for (let y = radius; y < height - radius; y++) {
            for (let x = radius; x < width - radius; x++) {
                let sumR = 0, sumG = 0, sumB = 0, count = 0;
                
                for (let dy = -radius; dy <= radius; dy++) {
                    for (let dx = -radius; dx <= radius; dx++) {
                        const idx = ((y + dy) * width + (x + dx)) * 4;
                        sumR += tempData[idx];
                        sumG += tempData[idx + 1];
                        sumB += tempData[idx + 2];
                        count++;
                    }
                }
                
                const idx = (y * width + x) * 4;
                const avgR = sumR / count;
                const avgG = sumG / count;
                const avgB = sumB / count;
                
                data[idx] = tempData[idx] * (1 - strength) + avgR * strength;
                data[idx + 1] = tempData[idx + 1] * (1 - colorStrength) + avgG * colorStrength;
                data[idx + 2] = tempData[idx + 2] * (1 - colorStrength) + avgB * colorStrength;
            }
        }
    }
    
    applySkinSmoothing(data, width, height) {
        const tempData = new Uint8ClampedArray(data);
        const strength = this.params.smoothSkin / 100;
        
        // 双边滤波近似（保边平滑）
        const spatialRadius = 2;
        const colorSigma = 50;
        
        for (let y = spatialRadius; y < height - spatialRadius; y++) {
            for (let x = spatialRadius; x < width - spatialRadius; x++) {
                const idx = (y * width + x) * 4;
                const centerR = tempData[idx];
                const centerG = tempData[idx + 1];
                const centerB = tempData[idx + 2];
                
                let sumR = 0, sumG = 0, sumB = 0, weightSum = 0;
                
                for (let dy = -spatialRadius; dy <= spatialRadius; dy++) {
                    for (let dx = -spatialRadius; dx <= spatialRadius; dx++) {
                        const nIdx = ((y + dy) * width + (x + dx)) * 4;
                        const nR = tempData[nIdx];
                        const nG = tempData[nIdx + 1];
                        const nB = tempData[nIdx + 2];
                        
                        // 颜色差异
                        const colorDist = Math.sqrt(
                            Math.pow(nR - centerR, 2) +
                            Math.pow(nG - centerG, 2) +
                            Math.pow(nB - centerB, 2)
                        );
                        
                        // 空间权重
                        const spatialWeight = Math.exp(-(dx * dx + dy * dy) / 8);
                        // 颜色权重
                        const colorWeight = Math.exp(-(colorDist * colorDist) / (2 * colorSigma * colorSigma));
                        
                        const weight = spatialWeight * colorWeight;
                        
                        sumR += nR * weight;
                        sumG += nG * weight;
                        sumB += nB * weight;
                        weightSum += weight;
                    }
                }
                
                data[idx] = tempData[idx] * (1 - strength) + (sumR / weightSum) * strength;
                data[idx + 1] = tempData[idx + 1] * (1 - strength) + (sumG / weightSum) * strength;
                data[idx + 2] = tempData[idx + 2] * (1 - strength) + (sumB / weightSum) * strength;
            }
        }
    }
    
    applyDetailEnhancement(data, width, height) {
        const tempData = new Uint8ClampedArray(data);
        
        // 锐化卷积核
        const sharpenKernel = [
            0, -1, 0,
            -1, 5, -1,
            0, -1, 0
        ];
        
        // 细节提升（高通滤波）
        const detailKernel = [
            -1, -1, -1,
            -1, 9, -1,
            -1, -1, -1
        ];
        
        const sharpenStrength = this.params.sharpen / 100;
        const detailStrength = this.params.detail / 100;
        const clarityStrength = this.params.clarity / 100;
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                let sumR = 0, sumG = 0, sumB = 0;
                
                // 应用锐化核
                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const idx = ((y + ky) * width + (x + kx)) * 4;
                        const kernelIdx = (ky + 1) * 3 + (kx + 1);
                        const weight = sharpenKernel[kernelIdx] * sharpenStrength +
                                     detailKernel[kernelIdx] * detailStrength * 0.3;
                        
                        sumR += tempData[idx] * weight;
                        sumG += tempData[idx + 1] * weight;
                        sumB += tempData[idx + 2] * weight;
                    }
                }
                
                const idx = (y * width + x) * 4;
                
                // 清晰度增强（局部对比度）
                const centerLum = 0.299 * tempData[idx] + 0.587 * tempData[idx + 1] + 0.114 * tempData[idx + 2];
                let avgLum = 0;
                let count = 0;
                
                for (let dy = -2; dy <= 2; dy++) {
                    for (let dx = -2; dx <= 2; dx++) {
                        const nIdx = ((y + dy) * width + (x + dx)) * 4;
                        avgLum += 0.299 * tempData[nIdx] + 0.587 * tempData[nIdx + 1] + 0.114 * tempData[nIdx + 2];
                        count++;
                    }
                }
                avgLum /= count;
                
                const clarityBoost = (centerLum - avgLum) * clarityStrength * 0.5;
                
                data[idx] = Math.max(0, Math.min(255, sumR + clarityBoost));
                data[idx + 1] = Math.max(0, Math.min(255, sumG + clarityBoost));
                data[idx + 2] = Math.max(0, Math.min(255, sumB + clarityBoost));
            }
        }
    }
    
    updateStats() {
        this.frameCount++;
        const currentTime = performance.now();
        const elapsed = currentTime - this.lastTime;
        
        if (elapsed >= 1000) {
            this.fps = Math.round(this.frameCount / elapsed * 1000);
            document.getElementById('fps').textContent = this.fps;
            this.frameCount = 0;
            this.lastTime = currentTime;
        }
        
        document.getElementById('processTime').textContent = 
            this.processingTime.toFixed(1) + 'ms';
    }
    
    takeSnapshot() {
        const link = document.createElement('a');
        link.download = `beautified_${Date.now()}.png`;
        link.href = this.canvas.toDataURL('image/png');
        link.click();
    }
}

// 预设配置
const presets = {
    natural: {
        brightness: 10, contrast: 15, saturation: 10, temperature: 0,
        sharpen: 20, detail: 15, clarity: 10,
        softLight: 15, shadowLift: 20, highlightSoft: 15, hdr: 10,
        smoothSkin: 20, whitening: 5, rosy: 5,
        denoise: 20, colorNoise: 15
    },
    bright: {
        brightness: 30, contrast: 25, saturation: 20, temperature: 10,
        sharpen: 35, detail: 25, clarity: 20,
        softLight: 25, shadowLift: 40, highlightSoft: 20, hdr: 15,
        smoothSkin: 30, whitening: 20, rosy: 10,
        denoise: 25, colorNoise: 20
    },
    soft: {
        brightness: 15, contrast: 10, saturation: 5, temperature: 5,
        sharpen: 15, detail: 10, clarity: 10,
        softLight: 40, shadowLift: 30, highlightSoft: 35, hdr: 10,
        smoothSkin: 50, whitening: 15, rosy: 8,
        denoise: 40, colorNoise: 35
    },
    vivid: {
        brightness: 20, contrast: 35, saturation: 40, temperature: 5,
        sharpen: 50, detail: 40, clarity: 35,
        softLight: 10, shadowLift: 25, highlightSoft: 20, hdr: 25,
        smoothSkin: 25, whitening: 10, rosy: 15,
        denoise: 20, colorNoise: 15
    },
    hdr: {
        brightness: 15, contrast: 30, saturation: 20, temperature: 0,
        sharpen: 45, detail: 35, clarity: 30,
        softLight: 15, shadowLift: 45, highlightSoft: 40, hdr: 50,
        smoothSkin: 20, whitening: 10, rosy: 8,
        denoise: 25, colorNoise: 20
    },
    portrait: {
        brightness: 20, contrast: 15, saturation: 15, temperature: 8,
        sharpen: 30, detail: 20, clarity: 15,
        softLight: 30, shadowLift: 35, highlightSoft: 30, hdr: 15,
        smoothSkin: 60, whitening: 25, rosy: 15,
        denoise: 35, colorNoise: 30
    }
};

function applyPreset(presetName) {
    const preset = presets[presetName];
    if (!preset) return;
    
    Object.keys(preset).forEach(key => {
        const slider = document.getElementById(key);
        const display = document.getElementById(`${key}-val`);
        if (slider && display) {
            slider.value = preset[key];
            display.textContent = preset[key];
            beautifier.params[key] = preset[key];
        }
    });
}

function resetAll() {
    const defaults = presets.natural;
    applyPreset('natural');
}

// 初始化
let beautifier;
window.addEventListener('DOMContentLoaded', () => {
    beautifier = new CameraBeautifier();

    const perfPanel = new UIComponents.PerformancePanel();
    setInterval(() => {
        perfPanel.setStat('FPS', beautifier.fps);
        perfPanel.setStat('处理', `${beautifier.processingTime.toFixed(1)}ms`);
        perfPanel.setStat('状态', beautifier.isProcessing ? '处理中' : '暂停');
        perfPanel.setStat('分辨率', `${beautifier.canvas.width}×${beautifier.canvas.height}`);
    }, 1000);
});
