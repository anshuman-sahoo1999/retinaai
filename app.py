from flask import Flask, render_template, request, jsonify
import os
import time
import random
from werkzeug.utils import secure_filename

app = Flask(__name__)

# Configure upload folder
UPLOAD_FOLDER = 'static/uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def simulate_inference(image_path):
    """
    Simulates a high-accuracy AI model inference.
    In a production environment, you would load a Keras/PyTorch model here.
    """
    # Simulate processing time
    time.sleep(2)
    
    # Randomly select a result for demonstration
    # 0: No DR, 1: Mild, 2: Moderate, 3: Severe, 4: Proliferative DR
    diagnosis_codes = [0, 1, 2, 3, 4]
    diagnosis_labels = [
        "No Diabetic Retinopathy",
        "Mild Non-Proliferative Diabetic Retinopathy",
        "Moderate Non-Proliferative Diabetic Retinopathy",
        "Severe Non-Proliferative Diabetic Retinopathy",
        "Proliferative Diabetic Retinopathy"
    ]
    
    # We'll weigh the results to show "No DR" more often for healthy-ish demos,
    # or just random for now.
    idx = random.randint(0, 4)
    confidence = random.uniform(88.5, 99.8)
    
    return {
        "class_id": idx,
        "label": diagnosis_labels[idx],
        "confidence": round(confidence, 2),
        "status": "Success",
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Add timestamp to avoid cache issues
        filename = f"{int(time.time())}_{filename}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Run inference
        result = simulate_inference(filepath)
        result['image_url'] = f"/static/uploads/{filename}"
        
        return jsonify(result)
    
    return jsonify({"error": "File type not allowed"}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)
