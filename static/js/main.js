document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const removeBtn = document.getElementById('removeBtn');
    const imagePreview = document.getElementById('imagePreview');
    const uploadPlaceholder = document.getElementById('uploadPlaceholder');
    const previewContainer = document.getElementById('previewContainer');
    
    const emptyState = document.getElementById('emptyState');
    const loadingState = document.getElementById('loadingState');
    const resultsContent = document.getElementById('resultsContent');
    const progressFill = document.querySelector('.progress-fill');
    
    let selectedFile = null;

    // --- File Selection Logic ---

    uploadArea.onclick = () => fileInput.click();

    fileInput.onchange = (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    };

    // Drag and Drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    uploadArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    function handleFile(file) {
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file.');
            return;
        }

        selectedFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            uploadPlaceholder.style.display = 'none';
            previewContainer.style.display = 'block';
            analyzeBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    }

    removeBtn.onclick = (e) => {
        e.stopPropagation();
        selectedFile = null;
        fileInput.value = '';
        uploadPlaceholder.style.display = 'flex';
        previewContainer.style.display = 'none';
        analyzeBtn.disabled = true;
        resetResults();
    };

    // --- Camera Logic ---
    const cameraModal = document.getElementById('cameraModal');
    const cameraBtn = document.getElementById('cameraBtn');
    const video = document.getElementById('video');
    const captureBtn = document.getElementById('captureBtn');
    const switchCameraBtn = document.getElementById('switchCameraBtn');

    let currentStream = null;
    let facingMode = "environment"; // Default to back camera

    async function startCamera() {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
        }

        try {
            const constraints = {
                video: {
                    facingMode: facingMode,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                    // Try to enable autofocus if supported
                    focusMode: { ideal: "continuous" }
                }
            };
            currentStream = await navigator.mediaDevices.getUserMedia(constraints);
            video.srcObject = currentStream;
            cameraModal.classList.add('active');
        } catch (err) {
            console.error("Camera error:", err);
            alert('Camera access denied or resolution not supported.');
        }
    }

    cameraBtn.onclick = () => {
        facingMode = "environment";
        startCamera();
    };

    switchCameraBtn.onclick = () => {
        facingMode = facingMode === "user" ? "environment" : "user";
        startCamera();
    };

    window.closeCamera = () => {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
        cameraModal.classList.remove('active');
    };

    captureBtn.onclick = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        
        canvas.toBlob((blob) => {
            const file = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
            handleFile(file);
            closeCamera();
        }, 'image/jpeg');
    };

    // --- Analysis Logic ---

    analyzeBtn.onclick = async () => {
        if (!selectedFile) return;

        // UI State Switch
        emptyState.style.display = 'none';
        resultsContent.style.display = 'none';
        loadingState.style.display = 'block';
        
        // Animated Progress
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 95) progress = 95;
            progressFill.style.width = `${progress}%`;
        }, 300);

        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            const response = await fetch('/predict', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            clearInterval(interval);
            progressFill.style.width = '100%';

            setTimeout(() => {
                if (data.error) {
                    alert(data.error);
                    resetResults();
                } else {
                    displayResults(data);
                }
            }, 500);

        } catch (err) {
            clearInterval(interval);
            alert('An error occurred during analysis.');
            resetResults();
        }
    };

    function displayResults(data) {
        loadingState.style.display = 'none';
        resultsContent.style.display = 'block';
        
        const diagnosisBadge = document.getElementById('diagnosisBadge');
        diagnosisBadge.innerText = data.label;
        
        // Color coding based on severity
        if (data.class_id === 0) {
            diagnosisBadge.style.borderColor = '#00ff88';
            diagnosisBadge.style.color = '#00ff88';
            diagnosisBadge.style.background = 'rgba(0, 255, 136, 0.1)';
        } else if (data.class_id > 2) {
            diagnosisBadge.style.borderColor = '#ff0055';
            diagnosisBadge.style.color = '#ff0055';
            diagnosisBadge.style.background = 'rgba(255, 0, 85, 0.1)';
        } else {
            diagnosisBadge.style.borderColor = '#ffd000';
            diagnosisBadge.style.color = '#ffd000';
            diagnosisBadge.style.background = 'rgba(255, 208, 0, 0.1)';
        }

        document.getElementById('confidenceValue').innerText = `${data.confidence}%`;
        document.getElementById('reportTime').innerText = data.timestamp;
        document.getElementById('reportId').innerText = `#DR-${Math.floor(1000 + Math.random() * 9000)}`;
        
        // Dynamic Summary
        const summaries = [
            "Clinical analysis shows no signs of Diabetic Retinopathy. Annual screening is recommended.",
            "Minimal signs detected. Routine monitoring and blood sugar control are advised.",
            "Moderate modifications observed. Prompt consultation with an ophthalmologist is necessary.",
            "Severe signs detected. Immediate clinical intervention is required to prevent further damage.",
            "Advanced stage detected. Urgent surgical or laser intervention may be necessary."
        ];
        document.getElementById('clinicalSummary').innerText = summaries[data.class_id];
    }

    function resetResults() {
        emptyState.style.display = 'flex';
        loadingState.style.display = 'none';
        resultsContent.style.display = 'none';
        progressFill.style.width = '0%';
    }
});
