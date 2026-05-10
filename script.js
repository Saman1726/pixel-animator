document.addEventListener("DOMContentLoaded", () => {
    // --- DOM Elements ---
    const canvas = document.getElementById("animationCanvas");
    const ctx = canvas.getContext("2d");
    const colorPicker = document.getElementById("color-picker");
    const playPauseBtn = document.getElementById("play-pause-btn");
    const addFrameBtn = document.getElementById("add-frame-btn");
    const prevFrameBtn = document.getElementById("prev-frame-btn");
    const nextFrameBtn = document.getElementById("next-frame-btn");
    const frameIndicator = document.getElementById("frame-indicator");
    const clearFrameBtn = document.getElementById("clear-frame-btn");
    const speedSlider = document.getElementById("speed-slider");
    const speedValue = document.getElementById("speed-value");
    const saveBtn = document.getElementById("save-btn");
    const loadInput = document.getElementById("load-input");

    // --- Editor Settings ---
    const gridSize = 32; // The number of cells in the grid (32x32)
    let selectedColor = "#000000";

    // --- State Management ---
    let frames = [];
    let currentFrameIndex = 0;
    let isPlaying = false;
    let isMouseDown = false;
    let animationFrameId;

    // --- Functions ---

    const setupCanvas = () => {
        canvas.width = 512;
        canvas.height = 512;
        ctx.imageSmoothingEnabled = false;
    };

    const createEmptyFrame = () => {
        const frame = new Array(gridSize).fill(0).map(() => new Array(gridSize).fill(null));
        return frame;
    };



    const renderGrid = () => {
        const cellSize = canvas.width / gridSize;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw the pixel data
        const frame = frames[currentFrameIndex];
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                if (frame[y][x]) {
                    ctx.fillStyle = frame[y][x];
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }

        // Draw grid lines
        ctx.strokeStyle = "#E0E0E0";
        ctx.lineWidth = 1;
        for (let i = 0; i <= gridSize; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cellSize, 0);
            ctx.lineTo(i * cellSize, canvas.height);
            ctx.moveTo(0, i * cellSize);
            ctx.lineTo(canvas.width, i * cellSize);
            ctx.stroke();
        }
    };

    const updateFrameIndicator = () => {
        frameIndicator.textContent = `Frame ${currentFrameIndex + 1} / ${frames.length}`;
    };

    const handleSave = () => {
        // Create a project object to save
        const project = {
            gridSize: gridSize,
            frames: frames,
            speed: speedSlider.value
        };

        // Convert the project to a JSON string
        const jsonString = JSON.stringify(project, null, 2);
        const blob = new Blob([jsonString], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        // Create a temporary link to trigger the download
        const a = document.createElement("a");
        a.href = url;
        a.download = "pixel-animation.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleLoad = (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const project = JSON.parse(e.target.result);

                // Validate the loaded project file
                if (!project.frames || !project.gridSize || !project.speed) {
                    alert("Invalid project file.");
                    return;
                }

                // Restore the editor state from the file
                frames = project.frames;
                // Note: We are not changing gridSize here, assuming it's fixed.
                speedSlider.value = project.speed;
                speedValue.textContent = project.speed;
                currentFrameIndex = 0;

                // Refresh the UI
                updateFrameIndicator();
                renderGrid();
                alert("Project loaded successfully!");

            } catch (error) {
                alert("Failed to load the project file. It might be corrupted.");
                console.error("Load error:", error);
            }
        };
        reader.readAsText(file);
        // Reset the input so you can load the same file again
        event.target.value = null;
    };

    const handleDraw = (event) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (event.clientX - rect.left) * scaleX;
        const y = (event.clientY - rect.top) * scaleY;

        const cellSize = canvas.width / gridSize;
        const gridX = Math.floor(x / cellSize);
        const gridY = Math.floor(y / cellSize);

        if (gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize) {
            frames[currentFrameIndex][gridY][gridX] = selectedColor;
            renderGrid();
        }
    };
    
    const playAnimation = () => {
        if (frames.length <= 1) {
            stopAnimation();
            return;
        }

        isPlaying = true;
        playPauseBtn.textContent = "Pause";
        let frameToPlay = 0;
        let lastFrameTime = Date.now();

        const animate = () => {
            const now = Date.now();
            const delta = now - lastFrameTime;
            const fps = speedSlider.value;
            const interval = 1000 / fps;

            if (delta > interval) {
                lastFrameTime = now - (delta % interval);
                frameToPlay = (frameToPlay + 1) % frames.length;
                const tempFrameIndex = currentFrameIndex;
                currentFrameIndex = frameToPlay;
                renderGrid();
                currentFrameIndex = tempFrameIndex; // Restore for editing
            }
            animationFrameId = requestAnimationFrame(animate);
        };
        animate();
    };

    const stopAnimation = () => {
        isPlaying = false;
        playPauseBtn.textContent = "Play";
        cancelAnimationFrame(animationFrameId);
        renderGrid(); // Restore the view to the current editing frame
    };

    // --- Event Listeners ---

    playPauseBtn.addEventListener("click", () => {
        isPlaying ? stopAnimation() : playAnimation();
    });

    addFrameBtn.addEventListener("click", () => {
        // Add a copy of the current frame for easier editing
        const newFrame = JSON.parse(JSON.stringify(frames[currentFrameIndex]));
        frames.splice(currentFrameIndex + 1, 0, newFrame);
        currentFrameIndex++;
        updateFrameIndicator();
        renderGrid();
    });

    prevFrameBtn.addEventListener("click", () => {
        if (currentFrameIndex > 0) {
            currentFrameIndex--;
            updateFrameIndicator();
            renderGrid();
        }
    });

    nextFrameBtn.addEventListener("click", () => {
        if (currentFrameIndex < frames.length - 1) {
            currentFrameIndex++;
            updateFrameIndicator();
            renderGrid();
        }
    });

    clearFrameBtn.addEventListener("click", () => {
        frames[currentFrameIndex] = createEmptyFrame();
        renderGrid();
    });

    speedSlider.addEventListener("input", (e) => {
        speedValue.textContent = e.target.value;
        if (isPlaying) {
            stopAnimation();
            playAnimation();
        }
    });

    canvas.addEventListener("mousedown", (e) => {
        isMouseDown = true;
        handleDraw(e);
    });

    canvas.addEventListener("mousemove", (e) => {
        if (isMouseDown) {
            handleDraw(e);
        }
    });

    canvas.addEventListener("mouseup", () => {
        isMouseDown = false;
    });

    canvas.addEventListener("mouseleave", () => {
        isMouseDown = false;
    });

    saveBtn.addEventListener("click", handleSave);
    loadInput.addEventListener("change", handleLoad);

    colorPicker.addEventListener("input", (e) => {
        selectedColor = e.target.value;
    });

    // --- Initialization ---
    const init = () => {
        setupCanvas();
        selectedColor = colorPicker.value;
        frames.push(createEmptyFrame());
        updateFrameIndicator();
        renderGrid();
    };

    init();
});
