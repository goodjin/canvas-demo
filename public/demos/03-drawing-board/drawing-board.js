class DrawingBoard {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.isDrawing = false;
        this.tool = 'brush';
        this.color = '#667eea';
        this.lineWidth = 5;
        this.startX = 0;
        this.startY = 0;
        this.history = [];
        this.historyStep = -1;
        
        this.setupCanvas();
        this.setupEventListeners();
        this.saveState();
    }

    setupCanvas() {
        this.canvas.width = Math.min(1200, window.innerWidth - 100);
        this.canvas.height = 700;
        
        // 白色背景
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        window.addEventListener('resize', () => {
            const oldData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
            this.canvas.width = Math.min(1200, window.innerWidth - 100);
            this.ctx.putImageData(oldData, 0, 0);
        });
    }

    setupEventListeners() {
        // 画布事件
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', (e) => this.stopDrawing(e));
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());

        // 触摸事件支持
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });

        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });

        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });

        // 工具按钮
        document.getElementById('brush').addEventListener('click', () => this.setTool('brush'));
        document.getElementById('eraser').addEventListener('click', () => this.setTool('eraser'));
        document.getElementById('line').addEventListener('click', () => this.setTool('line'));
        document.getElementById('rectangle').addEventListener('click', () => this.setTool('rectangle'));
        document.getElementById('circle').addEventListener('click', () => this.setTool('circle'));
        document.getElementById('fill').addEventListener('click', () => this.setTool('fill'));

        // 颜色和线宽
        document.getElementById('color').addEventListener('input', (e) => {
            this.color = e.target.value;
        });

        document.getElementById('lineWidth').addEventListener('input', (e) => {
            this.lineWidth = e.target.value;
            document.getElementById('lineWidthValue').textContent = this.lineWidth;
        });

        // 功能按钮
        document.getElementById('clear').addEventListener('click', () => this.clearCanvas());
        document.getElementById('undo').addEventListener('click', () => this.undo());
        document.getElementById('save').addEventListener('click', () => this.saveImage());
    }

    setTool(tool) {
        this.tool = tool;
        
        // 更新按钮状态
        document.querySelectorAll('.controls button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(tool).classList.add('active');
        
        // 改变鼠标样式
        if (tool === 'eraser') {
            this.canvas.style.cursor = 'cell';
        } else if (tool === 'fill') {
            this.canvas.style.cursor = 'pointer';
        } else {
            this.canvas.style.cursor = 'crosshair';
        }
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    startDrawing(e) {
        this.isDrawing = true;
        const pos = this.getMousePos(e);
        this.startX = pos.x;
        this.startY = pos.y;

        if (this.tool === 'brush' || this.tool === 'eraser') {
            this.ctx.beginPath();
            this.ctx.moveTo(this.startX, this.startY);
        }

        if (this.tool === 'fill') {
            this.floodFill(Math.floor(this.startX), Math.floor(this.startY), this.hexToRgb(this.color));
            this.saveState();
        }
    }

    draw(e) {
        if (!this.isDrawing) return;

        const pos = this.getMousePos(e);
        
        this.ctx.strokeStyle = this.tool === 'eraser' ? 'white' : this.color;
        this.ctx.lineWidth = this.lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        if (this.tool === 'brush' || this.tool === 'eraser') {
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.stroke();
        } else if (this.tool === 'line' || this.tool === 'rectangle' || this.tool === 'circle') {
            // 恢复上一个状态（用于实时预览）
            this.restoreState();
            
            if (this.tool === 'line') {
                this.drawLine(this.startX, this.startY, pos.x, pos.y);
            } else if (this.tool === 'rectangle') {
                this.drawRectangle(this.startX, this.startY, pos.x, pos.y);
            } else if (this.tool === 'circle') {
                this.drawCircle(this.startX, this.startY, pos.x, pos.y);
            }
        }
    }

    stopDrawing(e) {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        
        if (e && (this.tool === 'line' || this.tool === 'rectangle' || this.tool === 'circle')) {
            const pos = this.getMousePos(e);
            
            if (this.tool === 'line') {
                this.drawLine(this.startX, this.startY, pos.x, pos.y);
            } else if (this.tool === 'rectangle') {
                this.drawRectangle(this.startX, this.startY, pos.x, pos.y);
            } else if (this.tool === 'circle') {
                this.drawCircle(this.startX, this.startY, pos.x, pos.y);
            }
        }
        
        this.saveState();
    }

    drawLine(x1, y1, x2, y2) {
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();
    }

    drawRectangle(x1, y1, x2, y2) {
        this.ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }

    drawCircle(x1, y1, x2, y2) {
        const radius = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        this.ctx.beginPath();
        this.ctx.arc(x1, y1, radius, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
            a: 255
        } : null;
    }

    floodFill(x, y, fillColor) {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const pixels = imageData.data;
        const targetColor = this.getPixelColor(pixels, x, y);
        
        if (this.colorsMatch(targetColor, fillColor)) return;

        const pixelStack = [[x, y]];
        
        while (pixelStack.length > 0) {
            const [currentX, currentY] = pixelStack.pop();
            let y1 = currentY;
            
            while (y1 >= 0 && this.colorsMatch(this.getPixelColor(pixels, currentX, y1), targetColor)) {
                y1--;
            }
            y1++;
            
            let spanLeft = false;
            let spanRight = false;
            
            while (y1 < this.canvas.height && this.colorsMatch(this.getPixelColor(pixels, currentX, y1), targetColor)) {
                this.setPixelColor(pixels, currentX, y1, fillColor);
                
                if (currentX > 0) {
                    if (this.colorsMatch(this.getPixelColor(pixels, currentX - 1, y1), targetColor)) {
                        if (!spanLeft) {
                            pixelStack.push([currentX - 1, y1]);
                            spanLeft = true;
                        }
                    } else {
                        spanLeft = false;
                    }
                }
                
                if (currentX < this.canvas.width - 1) {
                    if (this.colorsMatch(this.getPixelColor(pixels, currentX + 1, y1), targetColor)) {
                        if (!spanRight) {
                            pixelStack.push([currentX + 1, y1]);
                            spanRight = true;
                        }
                    } else {
                        spanRight = false;
                    }
                }
                
                y1++;
            }
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }

    getPixelColor(pixels, x, y) {
        const index = (y * this.canvas.width + x) * 4;
        return {
            r: pixels[index],
            g: pixels[index + 1],
            b: pixels[index + 2],
            a: pixels[index + 3]
        };
    }

    setPixelColor(pixels, x, y, color) {
        const index = (y * this.canvas.width + x) * 4;
        pixels[index] = color.r;
        pixels[index + 1] = color.g;
        pixels[index + 2] = color.b;
        pixels[index + 3] = color.a;
    }

    colorsMatch(color1, color2) {
        return color1.r === color2.r && 
               color1.g === color2.g && 
               color1.b === color2.b && 
               color1.a === color2.a;
    }

    saveState() {
        this.historyStep++;
        if (this.historyStep < this.history.length) {
            this.history.length = this.historyStep;
        }
        this.history.push(this.canvas.toDataURL());
    }

    restoreState() {
        if (this.historyStep >= 0) {
            const img = new Image();
            img.src = this.history[this.historyStep];
            img.onload = () => {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.drawImage(img, 0, 0);
            };
        }
    }

    undo() {
        if (this.historyStep > 0) {
            this.historyStep--;
            this.restoreState();
        }
    }

    clearCanvas() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.saveState();
    }

    saveImage() {
        const link = document.createElement('a');
        link.download = 'drawing.png';
        link.href = this.canvas.toDataURL();
        link.click();
    }
}

// 初始化
const canvas = document.getElementById('drawingCanvas');
const drawingBoard = new DrawingBoard(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('工具', drawingBoard.tool);
    perfPanel.setStat('线宽', drawingBoard.lineWidth);
    perfPanel.setStat('历史', drawingBoard.history.length);
    perfPanel.setStat('画布', `${canvas.width}×${canvas.height}`);
}, 1000);
