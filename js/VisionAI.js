// js/VisionAI.js
const VisionAI = {
    camera: null,
    hands: null,
    canvasCtx: null,
    canvasElement: null,
    
    cursorPosition: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    currentPinchDistance: 100,
    isPointing: false,

    init: function() {
        console.log("👁️ VisionAI: Booting optical sensors...");
        const videoElement = document.getElementById('input_video');
        
        // Canvas setup for drawing lines
        this.canvasElement = document.getElementById('debug_canvas');
        this.canvasCtx = this.canvasElement.getContext('2d');
        
        this.hands = new window.Hands({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1, // Increased from 0 to 1 for better accuracy and less jitter
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.7 // Increased confidence so it doesn't guess wrongly
        });

        this.hands.onResults((res) => this.process(res));

        this.camera = new window.Camera(videoElement, {
            onFrame: async () => { await this.hands.send({image: videoElement}); },
            width: 640, height: 480
        });

        this.camera.start().then(() => console.log("👁️ VisionAI: Online."));
        
        // Handle window resize for accurate drawing
        window.addEventListener('resize', () => this.resizeCanvas());
        this.resizeCanvas();
    },

    resizeCanvas: function() {
        this.canvasElement.width = window.innerWidth;
        this.canvasElement.height = window.innerHeight;
    },

    process: function(results) {
        // 1. Clear the canvas every frame
        this.canvasCtx.save();
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const marks = results.multiHandLandmarks[0];
            
            // 🚀 VISUAL SKELETON (The Iron Man HUD)
            // Draw lines connecting the joints
            window.drawConnectors(this.canvasCtx, marks, window.HAND_CONNECTIONS, {
                color: 'rgba(0, 229, 255, 0.6)', lineWidth: 3 
            });
            // Draw dots on the joints
            window.drawLandmarks(this.canvasCtx, marks, {
                color: '#ff007f', lineWidth: 1, radius: 4 
            });

            // 2. Smooth Cursor Movement (LERP algorithm)
            // X coordinate ko flip kiya hai (1 - x) taaki mirror jaisa kaam kare
            const targetX = (1 - marks[8].x) * window.innerWidth;
            const targetY = marks[8].y * window.innerHeight;
            
            // 0.2 factor = Slower but incredibly smooth glide. No jitter!
            this.cursorPosition.x += (targetX - this.cursorPosition.x) * 0.2;
            this.cursorPosition.y += (targetY - this.cursorPosition.y) * 0.2;

            // 3. Pinch Gesture (Distance between Thumb and Index)
            const thumbX = (1 - marks[4].x) * window.innerWidth;
            const thumbY = marks[4].y * window.innerHeight;
            
            // Smooth out the pinch distance calculation too
            const rawPinch = Math.hypot(targetX - thumbX, targetY - thumbY);
            this.currentPinchDistance += (rawPinch - this.currentPinchDistance) * 0.3;

            // 4. Pointing Gesture (Index up, Middle down)
            this.isPointing = (marks[8].y < marks[6].y) && (marks[12].y > marks[10].y);

            // Update UI Cursor
            const cursorEl = document.getElementById('cursor');
            cursorEl.style.left = `${this.cursorPosition.x}px`;
            cursorEl.style.top = `${this.cursorPosition.y}px`;
        }
        
        this.canvasCtx.restore();
    }
};

export default VisionAI;