# 🧠 AIR PHYSICS LAB — Next-Gen AR Learning System

> A futuristic, zero-server interactive physics lab powered by Computer Vision and Real-Time Physics Simulation.

---

## 🚀 Overview

AIR PHYSICS LAB is a **browser-based interactive learning system** that allows users to **control physics simulations using hand gestures**.

No mouse. No keyboard.  
Just your hand in front of a webcam.

This project demonstrates how **Computer Vision + Physics Engine + Web Technologies** can create a next-generation education experience.

---

## 🎯 Key Features

### 🖐️ Hand Gesture Control
- Real-time hand tracking using webcam
- Move, grab, throw objects using natural gestures
- Pinch to interact with objects

### 🧪 Interactive Physics Chapters
- Newton’s Laws
- Kinematics
- Inclined Plane
- Pendulum Motion
- Spring System (Hooke’s Law)
- Fluid Buoyancy (Float & Sink)
- Electromagnetism
- Thermodynamics (Gas + Piston)
- Ray Optics (Laser Reflection)

---

### 🤖 AI Teacher Panel
- Explains concepts in real-time
- Shows formulas dynamically
- Guides user interaction

---

### 📊 Live Sensor Data
- Velocity, Energy, Pressure, etc.
- Real-time telemetry updates
- Scene-based dynamic values

---

### 🔦 Advanced Simulation
- Real-time physics (collision, gravity, force)
- Laser reflection using raycasting
- Fluid simulation using buoyancy approximation

---

## ⚙️ Tech Stack

| Technology | Purpose |
|----------|--------|
| Vanilla JavaScript (ES6) | Core Logic |
| MediaPipe Hands | Hand Tracking |
| Matter.js | Physics Engine |
| HTML5 Canvas | Rendering |
| CSS (Glassmorphism UI) | UI/UX Design |

---

## 🧠 Architecture

---

## ⚡ How It Works

1. Webcam captures live video
2. MediaPipe detects hand landmarks (21 points)
3. Finger gestures are interpreted (move, pinch, point)
4. Physics engine updates object behavior
5. Canvas renders real-time simulation

---

## 🔥 Engineering Highlights

### ✨ Object Grabbing System
- Uses physics constraints as invisible springs

### 💧 Fluid Simulation (Custom)
- No native support in Matter.js
- Implemented using Archimedes Principle approximation

### 🔥 Thermodynamics Engine
- Particle-based gas simulation
- Pressure via collision frequency

### 🔦 Laser Reflection System
- Custom raycasting + reflection math
- Accurate angle reflection (Angle i = Angle r)

---

## ⚡ Performance Optimization

- No backend (100% client-side)
- Uses requestAnimationFrame (60 FPS)
- Memory cleanup using:
  - `World.clear()`
  - `Engine.clear()`

---

## 📸 Demo

>try it by yourself   https://ar-physics-simulation.vercel.app/

---

## 🚀 Future Scope

- Multi-hand interaction
- 3D simulation (WebGL / Three.js)
- VR / AR integration
- AI voice assistant
- Real-world physics-based learning modules

---

## 🛠️ Setup Instructions

```bash
git clone <your-repo-link>
cd air-physics-lab
