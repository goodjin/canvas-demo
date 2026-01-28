class NeuralNetwork {
    constructor(layers) {
        this.layers = layers;
        this.weights = [];
        this.biases = [];
        this.activations = [];
        
        // 初始化权重和偏置
        for (let i = 0; i < layers.length - 1; i++) {
            const w = [];
            const b = [];
            for (let j = 0; j < layers[i + 1]; j++) {
                const row = [];
                for (let k = 0; k < layers[i]; k++) {
                    row.push((Math.random() - 0.5) * 2);
                }
                w.push(row);
                b.push((Math.random() - 0.5) * 2);
            }
            this.weights.push(w);
            this.biases.push(b);
        }
    }

    sigmoid(x) {
        return 1 / (1 + Math.exp(-x));
    }

    sigmoidDerivative(x) {
        return x * (1 - x);
    }

    forward(input) {
        this.activations = [input];
        let current = input;

        for (let i = 0; i < this.weights.length; i++) {
            const next = [];
            for (let j = 0; j < this.weights[i].length; j++) {
                let sum = this.biases[i][j];
                for (let k = 0; k < current.length; k++) {
                    sum += current[k] * this.weights[i][j][k];
                }
                next.push(this.sigmoid(sum));
            }
            current = next;
            this.activations.push(current);
        }

        return current;
    }

    backward(input, target, learningRate) {
        const output = this.forward(input);
        const errors = [];

        // 计算输出层误差
        const outputError = [];
        for (let i = 0; i < output.length; i++) {
            outputError.push(target[i] - output[i]);
        }
        errors.push(outputError);

        // 反向传播误差
        for (let i = this.weights.length - 1; i > 0; i--) {
            const layerError = [];
            for (let j = 0; j < this.weights[i - 1].length; j++) {
                let error = 0;
                for (let k = 0; k < this.weights[i].length; k++) {
                    error += errors[0][k] * this.weights[i][k][j];
                }
                layerError.push(error);
            }
            errors.unshift(layerError);
        }

        // 更新权重和偏置
        for (let i = 0; i < this.weights.length; i++) {
            for (let j = 0; j < this.weights[i].length; j++) {
                const delta = errors[i][j] * this.sigmoidDerivative(this.activations[i + 1][j]);
                
                for (let k = 0; k < this.weights[i][j].length; k++) {
                    this.weights[i][j][k] += learningRate * delta * this.activations[i][k];
                }
                this.biases[i][j] += learningRate * delta;
            }
        }

        // 返回损失
        let loss = 0;
        for (let i = 0; i < output.length; i++) {
            loss += Math.pow(target[i] - output[i], 2);
        }
        return loss / output.length;
    }

    predict(input) {
        const output = this.forward(input);
        return output[0] > 0.5 ? 1 : 0;
    }
}

class NeuralNetworkVisualizer {
    constructor(dataCanvas, networkCanvas) {
        this.dataCanvas = dataCanvas;
        this.networkCanvas = networkCanvas;
        this.dataCtx = dataCanvas.getContext('2d');
        this.networkCtx = networkCanvas.getContext('2d');
        
        this.dataCanvas.width = 600;
        this.dataCanvas.height = 600;
        this.networkCanvas.width = 600;
        this.networkCanvas.height = 600;

        this.trainingData = [];
        this.network = new NeuralNetwork([2, 8, 1]);
        this.learningRate = 0.1;
        this.hiddenNeurons = 8;
        this.epoch = 0;
        this.training = false;
        this.loss = 0;

        this.setupEventListeners();
        this.render();
    }

    setupEventListeners() {
        this.dataCanvas.addEventListener('click', (e) => {
            const rect = this.dataCanvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / this.dataCanvas.width;
            const y = (e.clientY - rect.top) / this.dataCanvas.height;
            const label = e.shiftKey ? 0 : 1;
            this.trainingData.push({ x, y, label });
            this.render();
        });

        document.getElementById('spiral').addEventListener('click', () => {
            this.generateSpiralData();
        });

        document.getElementById('circle').addEventListener('click', () => {
            this.generateCircleData();
        });

        document.getElementById('xor').addEventListener('click', () => {
            this.generateXORData();
        });

        document.getElementById('gaussian').addEventListener('click', () => {
            this.generateGaussianData();
        });

        document.getElementById('train').addEventListener('click', () => {
            this.training = true;
            this.train();
        });

        document.getElementById('pause').addEventListener('click', () => {
            this.training = false;
        });

        document.getElementById('reset').addEventListener('click', () => {
            this.network = new NeuralNetwork([2, this.hiddenNeurons, 1]);
            this.epoch = 0;
            this.loss = 0;
            this.render();
        });

        document.getElementById('clear').addEventListener('click', () => {
            this.trainingData = [];
            this.render();
        });

        document.getElementById('learningRate').addEventListener('input', (e) => {
            this.learningRate = parseFloat(e.target.value);
            document.getElementById('learningRateValue').textContent = this.learningRate.toFixed(2);
        });

        document.getElementById('hiddenNeurons').addEventListener('change', (e) => {
            this.hiddenNeurons = parseInt(e.target.value);
            document.getElementById('hiddenNeuronsValue').textContent = this.hiddenNeurons;
            this.network = new NeuralNetwork([2, this.hiddenNeurons, 1]);
            this.epoch = 0;
            this.render();
        });
    }

    generateSpiralData() {
        this.trainingData = [];
        const points = 100;
        
        for (let i = 0; i < points; i++) {
            const t = i / points * 4 * Math.PI;
            const r = t / (4 * Math.PI);
            
            // 螺旋 1
            const x1 = 0.5 + r * Math.cos(t) * 0.3;
            const y1 = 0.5 + r * Math.sin(t) * 0.3;
            this.trainingData.push({ x: x1, y: y1, label: 1 });
            
            // 螺旋 2
            const x2 = 0.5 + r * Math.cos(t + Math.PI) * 0.3;
            const y2 = 0.5 + r * Math.sin(t + Math.PI) * 0.3;
            this.trainingData.push({ x: x2, y: y2, label: 0 });
        }
        
        this.render();
    }

    generateCircleData() {
        this.trainingData = [];
        const points = 100;
        
        for (let i = 0; i < points; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.random();
            
            const x = 0.5 + r * Math.cos(angle) * 0.4;
            const y = 0.5 + r * Math.sin(angle) * 0.4;
            const label = r < 0.5 ? 1 : 0;
            
            this.trainingData.push({ x, y, label });
        }
        
        this.render();
    }

    generateXORData() {
        this.trainingData = [];
        const points = 50;
        
        for (let i = 0; i < points; i++) {
            const x = Math.random();
            const y = Math.random();
            const label = (x < 0.5) !== (y < 0.5) ? 1 : 0;
            this.trainingData.push({ x, y, label });
        }
        
        this.render();
    }

    generateGaussianData() {
        this.trainingData = [];
        const points = 100;
        
        for (let i = 0; i < points; i++) {
            // 类别 1
            const x1 = this.gaussian(0.3, 0.1);
            const y1 = this.gaussian(0.3, 0.1);
            this.trainingData.push({ x: x1, y: y1, label: 1 });
            
            // 类别 2
            const x2 = this.gaussian(0.7, 0.1);
            const y2 = this.gaussian(0.7, 0.1);
            this.trainingData.push({ x: x2, y: y2, label: 0 });
        }
        
        this.render();
    }

    gaussian(mean, std) {
        const u1 = Math.random();
        const u2 = Math.random();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        return Math.max(0, Math.min(1, mean + z * std));
    }

    train() {
        if (!this.training || this.trainingData.length === 0) return;

        let totalLoss = 0;
        
        // 训练一个 epoch
        for (let i = 0; i < this.trainingData.length; i++) {
            const data = this.trainingData[i];
            const input = [data.x, data.y];
            const target = [data.label];
            const loss = this.network.backward(input, target, this.learningRate);
            totalLoss += loss;
        }

        this.loss = totalLoss / this.trainingData.length;
        this.epoch++;

        // 计算准确率
        let correct = 0;
        for (let data of this.trainingData) {
            const prediction = this.network.predict([data.x, data.y]);
            if (prediction === data.label) correct++;
        }
        const accuracy = (correct / this.trainingData.length * 100).toFixed(1);

        document.getElementById('stats').textContent = 
            `训练轮次: ${this.epoch} | 损失: ${this.loss.toFixed(3)} | 准确率: ${accuracy}%`;

        this.render();

        if (this.training) {
            requestAnimationFrame(() => this.train());
        }
    }

    render() {
        this.renderData();
        this.renderNetwork();
    }

    renderData() {
        const ctx = this.dataCtx;
        const w = this.dataCanvas.width;
        const h = this.dataCanvas.height;

        // 清空画布
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(0, 0, w, h);

        // 绘制决策边界
        const resolution = 2;
        const imageData = ctx.createImageData(w, h);
        
        for (let y = 0; y < h; y += resolution) {
            for (let x = 0; x < w; x += resolution) {
                const nx = x / w;
                const ny = y / h;
                const output = this.network.forward([nx, ny])[0];
                
                const color = output > 0.5 ? 
                    [100, 150, 250, 100] : 
                    [250, 150, 100, 100];
                
                for (let dy = 0; dy < resolution; dy++) {
                    for (let dx = 0; dx < resolution; dx++) {
                        const idx = ((y + dy) * w + (x + dx)) * 4;
                        imageData.data[idx] = color[0];
                        imageData.data[idx + 1] = color[1];
                        imageData.data[idx + 2] = color[2];
                        imageData.data[idx + 3] = color[3];
                    }
                }
            }
        }
        ctx.putImageData(imageData, 0, 0);

        // 绘制训练数据点
        for (let data of this.trainingData) {
            ctx.beginPath();
            ctx.arc(data.x * w, data.y * h, 6, 0, Math.PI * 2);
            ctx.fillStyle = data.label === 1 ? '#2563eb' : '#dc2626';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // 绘制网格
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 10; i++) {
            ctx.beginPath();
            ctx.moveTo(i * w / 10, 0);
            ctx.lineTo(i * w / 10, h);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(0, i * h / 10);
            ctx.lineTo(w, i * h / 10);
            ctx.stroke();
        }
    }

    renderNetwork() {
        const ctx = this.networkCtx;
        const w = this.networkCanvas.width;
        const h = this.networkCanvas.height;

        // 清空画布
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, w, h);

        const layers = this.network.layers;
        const positions = [];

        // 计算神经元位置
        for (let i = 0; i < layers.length; i++) {
            const layerPositions = [];
            const x = 100 + i * (w - 200) / (layers.length - 1);
            const spacing = h / (layers[i] + 1);
            
            for (let j = 0; j < layers[i]; j++) {
                const y = spacing * (j + 1);
                layerPositions.push({ x, y });
            }
            positions.push(layerPositions);
        }

        // 绘制连接（权重）
        for (let i = 0; i < this.network.weights.length; i++) {
            for (let j = 0; j < this.network.weights[i].length; j++) {
                for (let k = 0; k < this.network.weights[i][j].length; k++) {
                    const weight = this.network.weights[i][j][k];
                    const alpha = Math.min(1, Math.abs(weight));
                    const color = weight > 0 ? 
                        `rgba(100, 200, 100, ${alpha})` : 
                        `rgba(200, 100, 100, ${alpha})`;
                    
                    ctx.strokeStyle = color;
                    ctx.lineWidth = Math.abs(weight) * 2;
                    ctx.beginPath();
                    ctx.moveTo(positions[i][k].x, positions[i][k].y);
                    ctx.lineTo(positions[i + 1][j].x, positions[i + 1][j].y);
                    ctx.stroke();
                }
            }
        }

        // 绘制神经元
        for (let i = 0; i < positions.length; i++) {
            for (let j = 0; j < positions[i].length; j++) {
                const pos = positions[i][j];
                const activation = this.network.activations[i] ? 
                    this.network.activations[i][j] || 0 : 0;
                
                // 发光效果
                ctx.shadowBlur = 20;
                ctx.shadowColor = `rgba(100, 150, 250, ${activation})`;
                
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, 15, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(100, 150, 250, ${0.3 + activation * 0.7})`;
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                ctx.shadowBlur = 0;
            }
        }

        // 绘制层标签
        ctx.fillStyle = '#fff';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('输入层', positions[0][0].x, 30);
        for (let i = 1; i < positions.length - 1; i++) {
            ctx.fillText(`隐藏层 ${i}`, positions[i][0].x, 30);
        }
        ctx.fillText('输出层', positions[positions.length - 1][0].x, 30);
    }
}

// 初始化
const dataCanvas = document.getElementById('dataCanvas');
const networkCanvas = document.getElementById('networkCanvas');
const visualizer = new NeuralNetworkVisualizer(dataCanvas, networkCanvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('轮次', visualizer.epoch);
    perfPanel.setStat('损失', visualizer.loss.toFixed(4));
    perfPanel.setStat('样本', visualizer.trainingData.length);
    perfPanel.setStat('隐藏层', visualizer.hiddenNeurons);
}, 1000);
