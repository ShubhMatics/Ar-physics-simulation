// js/main.js
import VisionAI from './VisionAI.js';
import PhysicsCore from './PhysicsCore.js';

const cursorEl = document.getElementById('cursor');
const aiInst = document.getElementById('ai-instruction');
const aiChat = document.getElementById('ai-chat');
const aiFormula = document.getElementById('ai-formula');
const aiIndicator = document.getElementById('ai-indicator');

const AI_DB = {
    'newton': { 
        inst: "Action: Pinch (🤏) specific objects to trigger laws!", 
        expl: "1st Law: Pinch Car to Brake. 2nd Law: Pinch Pink/Cyan boxes to apply 0.05N Force. 3rd Law: Pinch Cannon to FIRE! Watch the Cannon recoil backwards as the ball shoots forwards.", 
        form: "Inertia | a = F/m | Action = -Reaction", 
        labels: ["Passenger Vel.", "Light Cart Vel.", "Cannon Recoil Vel."] 
    },
    'kinematics': { inst: "Action: Pinch (🤏) the box and throw it.", expl: "Throwing creates Velocity.", form: "K.E. = ½mv²", labels: ["Velocity", "Mass", "Energy"] },
    'incline': { inst: "Action: Grab the pink box and slide it.", expl: "Gravity pulls down, friction opposes.", form: "F = mg(sinθ) - μmg(cosθ)", labels: ["Box Velocity", "Friction", "Angle"] },
    'pendulum': { inst: "Action: Grab the bob and pull it to the side.", expl: "Gravity acts as a restoring force.", form: "T = 2π√(L/g)", labels: ["Velocity", "Angle", "State"] },
    'springs': { inst: "Action: Pull the mass down and release it.", expl: "The more you stretch, the harder it pulls back.", form: "F = -kx", labels: ["Extension (x)", "Stiffness (k)", "Force"] },
    'fluids': { inst: "Action: Watch them interact with the water.", expl: "Wood density (0.0005) < Water (0.001) so it Floats. Iron density (0.005) > Water so it Sinks.", form: "Fb = ρ × V × g", labels: ["Wood Status", "Iron Status", "Water Density"] },
    'magnetism': { inst: "Action: Bring your hand near electrons and Pinch.", expl: "Lorentz Force bends moving charges.", form: "F = q(v × B)", labels: ["Electron Speed", "Field Status", "Force"] },
    'thermo': { inst: "Action: Grab the Piston and push it DOWN.", expl: "Decreasing Volume increases Pressure.", form: "P₁V₁ = P₂V₂", labels: ["Volume", "Pressure", "Temp"] },
    'optics': { inst: "Action: Move hand near Mirror to rotate it.", expl: "Mirror tracks your hand! Bounce laser to the Target Box.", form: "Angle i = Angle r", labels: ["Mirror Angle", "Target Status", "Reflection"] }
};

function startApp() {
    VisionAI.init();
    PhysicsCore.init();
    
    document.querySelectorAll('.ch-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.ch-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const scene = btn.getAttribute('data-scene');
            PhysicsCore.loadScene(scene);
            updateAIPanel(scene);
        });
    });

    updateAIPanel('newton');
    requestAnimationFrame(gameLoop);
}

function updateAIPanel(scene) {
    if(!AI_DB[scene]) return;
    const data = AI_DB[scene];
    aiInst.innerText = data.inst;
    aiChat.innerText = data.expl;
    aiFormula.innerText = data.form;
    document.getElementById('t-label-1').innerText = data.labels[0] + ":";
    document.getElementById('t-label-2').innerText = data.labels[1] + ":";
    document.getElementById('t-label-3').innerText = data.labels[2] + ":";
}

function updateTelemetry(scene, isPinching) {
    const val1 = document.getElementById('t-val-1');
    const val2 = document.getElementById('t-val-2');
    const val3 = document.getElementById('t-val-3');
    aiIndicator.style.background = '#ff007f'; 

    if (!PhysicsCore.world || !PhysicsCore.specialVars) return;
    const vars = PhysicsCore.specialVars;

    try {
        switch(scene) {
            case 'newton':
                if (vars.passenger && vars.light && vars.cannon) {
                    let passV = Math.abs(vars.passenger.velocity.x);
                    let lV = Math.abs(vars.light.velocity.x);
                    let recoilV = Math.abs(vars.cannon.velocity.x);
                    let active = PhysicsCore.activeBody;
                    
                    val1.innerText = passV.toFixed(1) + " m/s"; 
                    val2.innerText = lV.toFixed(1) + " m/s";
                    val3.innerText = recoilV.toFixed(2) + " m/s"; // Live Recoil Velocity
                    
                    if(isPinching && active) aiIndicator.style.background = '#00e5ff';
                }
                break;

            case 'fluids':
                if (vars.wood && vars.iron) {
                    let wDepth = (vars.wood.position.y - vars.waterLevel);
                    let iDepth = (vars.iron.position.y - vars.waterLevel);
                    val1.innerText = wDepth <= 10 ? `Floating` : `Rising...`; 
                    val2.innerText = iDepth > 10 ? `Sinking` : `Dropping...`; 
                    val3.innerText = "1.0 g/cm³";
                }
                break;

            case 'kinematics':
                if (vars.box) {
                    let vel = Math.hypot(vars.box.velocity.x, vars.box.velocity.y);
                    let mass = vars.box.mass;
                    val1.innerText = vel.toFixed(2) + " m/s"; 
                    val2.innerText = mass.toFixed(1) + " kg";
                    val3.innerText = (0.5 * mass * vel * vel).toFixed(1) + " J";
                }
                break;

            case 'springs':
                if (vars.mass) {
                    let massY = vars.mass.position.y;
                    let displacement = massY - (50 + vars.restLength); 
                    let force = Math.abs(-vars.k * displacement); 
                    val1.innerText = displacement.toFixed(1) + " px"; 
                    val2.innerText = vars.k.toFixed(3) + " N/m";
                    val3.innerText = force.toFixed(2) + " N";
                }
                break;

            case 'pendulum':
                if (vars.bob) {
                    let vel = Math.hypot(vars.bob.velocity.x, vars.bob.velocity.y);
                    let angleDeg = (Math.atan2(vars.bob.position.x - (window.innerWidth/2), vars.bob.position.y - 50) * 180 / Math.PI).toFixed(1);
                    val1.innerText = vel.toFixed(2) + " m/s"; 
                    val2.innerText = Math.abs(angleDeg) + "°"; 
                    val3.innerText = vel > 0.5 ? "Swinging" : "Resting";
                }
                break;

            case 'incline':
                if (vars.box) {
                    let vel = Math.hypot(vars.box.velocity.x, vars.box.velocity.y);
                    val1.innerText = vel.toFixed(2) + " m/s"; 
                    val2.innerText = "0.10 μ"; 
                    val3.innerText = "30°";
                }
                break;

            case 'magnetism':
                val1.innerText = "8.0 m/s"; 
                val2.innerText = isPinching ? "B-Field ON" : "B-Field OFF"; 
                val3.innerText = isPinching ? "Active Force" : "0.0 N";
                if(isPinching) aiIndicator.style.background = '#00ffcc';
                break;

            case 'thermo':
                if (vars.piston) {
                    let volume = Math.max(10, (window.innerHeight/2 + 200) - vars.piston.position.y);
                    let pressure = (100000 / volume).toFixed(0); 
                    val1.innerText = volume.toFixed(0) + " L"; 
                    val2.innerText = pressure + " Pa"; 
                    val3.innerText = "Constant (K)";
                }
                break;

            case 'optics':
                if (vars.mirror) {
                    let angleDeg = Math.abs((vars.mirror.angle * 180 / Math.PI) % 90).toFixed(1);
                    let hit = vars.laserHit;
                    val1.innerText = angleDeg + "°"; 
                    val2.innerText = hit ? "LOCKED 🎯" : "Searching..."; 
                    val3.innerText = hit ? "Target Hit" : "--";
                    if(hit) aiIndicator.style.background = '#00ffcc';
                }
                break;
        }
    } catch(e) {}
}

function gameLoop() {
    const pos = VisionAI.cursorPosition;
    const isPinching = VisionAI.currentPinchDistance < 45;

    cursorEl.style.backgroundColor = isPinching ? "rgba(255, 0, 127, 0.6)" : "transparent";
    cursorEl.style.transform = isPinching ? "translate(-50%, -50%) scale(0.6)" : "translate(-50%, -50%) scale(1)";

    if(PhysicsCore.world) {
        PhysicsCore.handleInteraction(pos, isPinching);
        PhysicsCore.updateFields(pos, isPinching);
        updateTelemetry(PhysicsCore.currentScene, isPinching);
    }

    requestAnimationFrame(gameLoop);
}

window.onload = startApp;