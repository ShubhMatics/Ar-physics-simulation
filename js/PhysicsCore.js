// js/PhysicsCore.js
const { Engine, Render, Runner, World, Bodies, Constraint, Composite, Query, Events, Body } = window.Matter;

// Custom Math for Perfect Laser Reflection
function getIntersection(A, B, C, D) {
    const tTop = (A.x - C.x)*(C.y - D.y) - (A.y - C.y)*(C.x - D.x);
    const uTop = (A.x - C.x)*(A.y - B.y) - (A.y - C.y)*(A.x - B.x);
    const bottom = (A.x - B.x)*(C.y - D.y) - (A.y - B.y)*(C.x - D.x);
    if (bottom !== 0) {
        const t = tTop / bottom;
        const u = uTop / bottom;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: A.x + t*(B.x - A.x), y: A.y + t*(B.y - A.y) };
    }
    return null;
}

const PhysicsCore = {
    engine: null, world: null, render: null, activeBody: null, handConstraint: null,
    currentScene: '', specialVars: {}, laserEvent: null,
    lastPos: {x: 0, y: 0}, lastPinching: false,

    init: function() {
        this.engine = Engine.create();
        this.world = this.engine.world;
        this.render = Render.create({
            element: document.getElementById('canvas-container'),
            engine: this.engine,
            options: { width: window.innerWidth, height: window.innerHeight, wireframes: false, background: 'transparent' }
        });
        Render.run(this.render);
        Runner.run(Runner.create(), this.engine);

        Events.on(this.render, 'afterRender', () => {
            if(this.currentScene === 'optics') this.drawLaser();
        });

        Events.on(this.engine, 'beforeUpdate', () => {
            this.applyContinuousPhysics();
        });

        this.loadScene('newton');
    },

    loadScene: function(sceneName) {
        this.currentScene = sceneName;
        World.clear(this.world, false);
        Engine.clear(this.engine);
        this.activeBody = null;
        this.specialVars = {}; 
        if(this.handConstraint) this.handConstraint = null;

        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const floor = Bodies.rectangle(cx, window.innerHeight, window.innerWidth, 60, { isStatic: true, render: {fillStyle: '#1a1a2e'} });
        World.add(this.world, floor);

        if (sceneName === 'newton') {
            this.engine.world.gravity.y = 1;
            
            // 1. Inertia Car
            const car = Bodies.rectangle(cx - 300, cy - 150, 160, 40, { frictionAir: 0, friction: 0, render: {fillStyle: '#00e5ff'} });
            const passenger = Bodies.rectangle(cx - 300, cy - 200, 40, 40, { friction: 0.5, mass: 1, render: {fillStyle: '#ffcc00'} });
            const track1 = Bodies.rectangle(cx, cy - 100, window.innerWidth, 20, { isStatic: true, friction: 0, render: {fillStyle: '#444'} });

            // 2. F=ma Boxes
            const heavyBox = Bodies.rectangle(cx - 200, cy, 70, 70, { mass: 50, frictionAir: 0.05, friction: 0, render: {fillStyle: '#ff007f'} });
            const lightBox = Bodies.rectangle(cx - 200, cy + 100, 40, 40, { mass: 2, frictionAir: 0.05, friction: 0, render: {fillStyle: '#00ffcc'} });
            const track2 = Bodies.rectangle(cx, cy + 150, window.innerWidth, 20, { isStatic: true, friction: 0, render: {fillStyle: '#444'} });

            // 🌟 3. NEW ACTION-REACTION CANNON (Flawless 3rd Law)
            const cannon = Bodies.rectangle(cx + 100, cy + 260, 90, 40, { mass: 40, frictionAir: 0.02, friction: 0, render: {fillStyle: '#888'} });
            const cannonball = Bodies.circle(cx + 165, cy + 260, 15, { mass: 2, frictionAir: 0.01, friction: 0, render: {fillStyle: '#ff5500'} });
            const track3 = Bodies.rectangle(cx, cy + 300, window.innerWidth, 20, { isStatic: true, friction: 0, render: {fillStyle: '#444'} });

            this.specialVars = { car: car, passenger: passenger, heavy: heavyBox, light: lightBox, cannon: cannon, cannonball: cannonball };
            World.add(this.world, [track1, car, passenger, track2, heavyBox, lightBox, track3, cannon, cannonball]);

            Body.setVelocity(car, {x: 4, y: 0});
            Body.setVelocity(passenger, {x: 4, y: 0});
        }
        else if (sceneName === 'fluids') {
            this.engine.world.gravity.y = 1;
            this.specialVars.waterLevel = cy;
            const waterArea = Bodies.rectangle(cx, cy + 200, window.innerWidth, 400, { isStatic: true, isSensor: true, render: {fillStyle: 'rgba(0, 255, 204, 0.2)'} });
            
            const iron = Bodies.circle(cx - 150, cy - 100, 30, { density: 0.005, frictionAir: 0.001, render: {fillStyle: '#888'} }); 
            const wood = Bodies.rectangle(cx + 150, cy - 100, 60, 60, { density: 0.0005, frictionAir: 0.001, render: {fillStyle: '#d2b48c'} }); 
            
            this.specialVars = { iron: iron, wood: wood, fluidDensity: 0.001 };
            World.add(this.world, [waterArea, iron, wood]);
        }
        else if (sceneName === 'optics') {
            this.engine.world.gravity.y = 0;
            const mirror = Bodies.rectangle(cx, cy, 250, 10, { isStatic: true, render: {fillStyle: '#00ffff'}, angle: Math.PI / 4 });
            const laserSource = Bodies.rectangle(50, cy, 40, 20, { isStatic: true, render: {fillStyle: '#ff0000'} });
            const targetBox = Bodies.rectangle(window.innerWidth - 100, cy - 200, 80, 80, { isStatic: true, isSensor: true, render: {fillStyle: '#333'} }); 
            
            this.specialVars = { mirror: mirror, emitter: laserSource, targetBox: targetBox, laserHit: false };
            World.add(this.world, [mirror, laserSource, targetBox]);
        }
        else if (sceneName === 'kinematics') {
            this.engine.world.gravity.y = 1;
            const box = Bodies.rectangle(cx, 200, 60, 60, { mass: 5, render: {fillStyle: '#00e5ff'} });
            this.specialVars = { box: box };
            World.add(this.world, box);
        } 
        else if (sceneName === 'incline') {
            this.engine.world.gravity.y = 1;
            const ramp = Bodies.rectangle(cx, cy + 100, 600, 20, { isStatic: true, angle: Math.PI / 6, friction: 0.1, render: {fillStyle: '#00ffcc'} });
            const box = Bodies.rectangle(cx - 200, cy - 100, 50, 50, { friction: 0.1, mass: 5, render: {fillStyle: '#ff007f'} });
            this.specialVars = { box: box };
            World.add(this.world, [ramp, box]);
        }
        else if (sceneName === 'pendulum') {
            this.engine.world.gravity.y = 1;
            const bob = Bodies.circle(cx + 150, 250, 40, { mass: 10, frictionAir: 0.001, render: {fillStyle: '#ffcc00'} });
            this.specialVars = { bob: bob };
            World.add(this.world, [bob, Constraint.create({ pointA: {x: cx, y: 50}, bodyB: bob, length: 300, stiffness: 1, render: {strokeStyle: '#fff'} })]);
        }
        else if (sceneName === 'springs') {
            this.engine.world.gravity.y = 1;
            const mass = Bodies.rectangle(cx, 300, 60, 60, { mass: 8, frictionAir: 0.05, render: {fillStyle: '#ff007f'} });
            this.specialVars = { restLength: 200, mass: mass, k: 0.02 };
            World.add(this.world, [mass, Constraint.create({ pointA: {x: cx, y: 50}, bodyB: mass, length: 200, stiffness: 0.02, damping: 0.05, render: {type: 'spring', strokeStyle: '#ff007f', lineWidth: 4} })]);
        }
        else if (sceneName === 'magnetism') {
            this.engine.world.gravity.y = 0; 
            for(let i=0; i<20; i++) {
                const electron = Bodies.circle(50, cy - 150 + (i*15), 5, { frictionAir: 0, mass: 0.1, render: {fillStyle: '#ffcc00'} });
                Body.setVelocity(electron, {x: 8, y: 0});
                World.add(this.world, electron);
            }
        }
        else if (sceneName === 'thermo') {
            this.engine.world.gravity.y = 0; 
            const piston = Bodies.rectangle(cx, cy - 150, 280, 40, { render: {fillStyle: '#ff5500'}, frictionAir: 0.5 });
            this.specialVars = { piston: piston };
            World.add(this.world, [
                Bodies.rectangle(cx - 150, cy, 20, 400, { isStatic: true, render: {fillStyle: '#555'} }),
                Bodies.rectangle(cx + 150, cy, 20, 400, { isStatic: true, render: {fillStyle: '#555'} }),
                Bodies.rectangle(cx, cy + 200, 320, 20, { isStatic: true, render: {fillStyle: '#555'} }),
                piston
            ]);
            for(let i=0; i<40; i++) {
                const particle = Bodies.circle(cx - 100 + Math.random()*200, cy + Math.random()*150, 5, { render: {fillStyle: '#ffcc00'}, friction: 0, frictionAir: 0, restitution: 1.05, mass: 0.001, inertia: Infinity });
                Body.setVelocity(particle, {x: (Math.random()-0.5)*18, y: (Math.random()-0.5)*18});
                World.add(this.world, particle);
            }
        }
    },

    handleInteraction: function(pos, isPinching) {
        if (isPinching) {
            if (this.currentScene === 'optics' && this.specialVars.mirror) {
                if (Math.hypot(pos.x - this.specialVars.mirror.position.x, pos.y - this.specialVars.mirror.position.y) < 300) {
                    let newAngle = Math.atan2(pos.y - this.specialVars.mirror.position.y, pos.x - this.specialVars.mirror.position.x);
                    Body.setAngle(this.specialVars.mirror, newAngle);
                }
                return;
            }

            const bodies = Composite.allBodies(this.world).filter(b => !b.isSensor);
            const hit = Query.point(bodies, pos);
            if (hit.length > 0) { this.activeBody = hit[0]; }

            if (this.currentScene === 'newton') return;

            if (!this.handConstraint && this.activeBody && this.currentScene !== 'magnetism') {
                this.handConstraint = Constraint.create({ pointA: pos, bodyB: this.activeBody, stiffness: 0.1, render: { strokeStyle: '#fff', lineWidth: 2 } });
                World.add(this.world, this.handConstraint);
            } else if (this.handConstraint) { 
                this.handConstraint.pointA = pos; 
            }
        } else {
            this.activeBody = null;
            if (this.handConstraint) {
                World.remove(this.world, this.handConstraint);
                this.handConstraint = null;
            }
        }
    },

    updateFields: function(pos, isPinching) {
        this.lastPos = pos;
        this.lastPinching = isPinching;
    },

    applyContinuousPhysics: function() {
        if (!this.world || !this.specialVars) return;
        
        const bodies = Composite.allBodies(this.world).filter(b => !b.isStatic && !b.isSensor);
        const isPinching = this.lastPinching;
        const pos = this.lastPos;

        if (this.currentScene === 'newton') {
            const { car, passenger, heavy, light, cannon, cannonball } = this.specialVars;
            
            // 1st Law
            if (isPinching && this.activeBody === car) {
                Body.setVelocity(car, { x: 0, y: 0 }); 
            } else if (car && car.position.x < window.innerWidth) {
                Body.setVelocity(car, { x: 4, y: 0 });
                if(passenger.position.y < car.position.y - 10) Body.setVelocity(passenger, { x: 4, y: passenger.velocity.y }); 
            }

            // 2nd Law
            if (isPinching && this.activeBody === heavy) Body.applyForce(heavy, heavy.position, { x: 0.05, y: 0 });
            if (isPinching && this.activeBody === light) Body.applyForce(light, light.position, { x: 0.05, y: 0 });

            // 🌟 3rd Law: Cannon fires! Equal and opposite forces!
            if (isPinching && (this.activeBody === cannon || this.activeBody === cannonball)) {
                // Action: Push Ball Right
                Body.applyForce(cannonball, cannonball.position, { x: 0.06, y: 0 });
                // Reaction: Push Cannon Left (Recoil)
                Body.applyForce(cannon, cannon.position, { x: -0.06, y: 0 });
            }

            // Screen Looping Resets
            if(car && car.position.x > window.innerWidth) { Body.setPosition(car, {x: 50, y: car.position.y}); Body.setPosition(passenger, {x: 50, y: passenger.position.y}); }
            if(heavy && heavy.position.x > window.innerWidth) { Body.setPosition(heavy, {x: 100, y: heavy.position.y}); Body.setVelocity(heavy, {x:0, y:0}); }
            if(light && light.position.x > window.innerWidth) { Body.setPosition(light, {x: 100, y: light.position.y}); Body.setVelocity(light, {x:0, y:0}); }
            
            // Cannon Reset
            const cx = window.innerWidth / 2;
            if(cannonball && cannonball.position.x > window.innerWidth || cannon && cannon.position.x < 0) { 
                Body.setPosition(cannon, {x: cx + 100, y: cannon.position.y}); Body.setVelocity(cannon, {x:0, y:0}); 
                Body.setPosition(cannonball, {x: cx + 165, y: cannonball.position.y}); Body.setVelocity(cannonball, {x:0, y:0}); 
            }
        }
        else if (this.currentScene === 'fluids') {
            const { wood, iron, waterLevel, fluidDensity } = this.specialVars;
            const gravity = this.engine.world.gravity.y * this.engine.world.gravity.scale;

            const applyTrueBuoyancy = (body) => {
                if (!body) return;
                const bodyHeight = body.bounds.max.y - body.bounds.min.y;
                const depth = body.bounds.max.y - waterLevel;

                if (depth > 0) {
                    const submergedRatio = Math.min(1, Math.max(0, depth / bodyHeight));
                    const buoyancyForce = body.area * submergedRatio * fluidDensity * gravity;
                    Body.applyForce(body, body.position, { x: 0, y: -buoyancyForce });
                    body.frictionAir = 0.05; 
                } else {
                    body.frictionAir = 0.001; 
                }
            };
            applyTrueBuoyancy(wood); applyTrueBuoyancy(iron);
        }
        else if (this.currentScene === 'magnetism') {
            bodies.forEach(body => {
                if (isPinching && Math.hypot(body.position.x - pos.x, body.position.y - pos.y) < 250) {
                    Body.applyForce(body, body.position, { x: -body.velocity.y * 0.003, y: body.velocity.x * 0.003 });
                }
                if (body.position.x > window.innerWidth || body.position.y > window.innerHeight || body.position.y < 0) {
                    Body.setPosition(body, {x: 50, y: window.innerHeight/2 - 100 + Math.random()*50}); Body.setVelocity(body, {x: 8, y: 0});
                }
            });
        }
        else if (this.currentScene === 'thermo' && this.specialVars.piston) {
            const piston = this.specialVars.piston;
            const lockedY = Math.max(window.innerHeight/2 - 200, Math.min(piston.position.y, window.innerHeight/2 + 150));
            Body.setPosition(piston, { x: window.innerWidth / 2, y: lockedY });
            Body.setAngle(piston, 0);

            bodies.forEach(b => {
                if(b.circleRadius === 5 && Math.hypot(b.velocity.x, b.velocity.y) < 8) {
                    let boostX = b.velocity.x === 0 ? 1 : Math.sign(b.velocity.x);
                    let boostY = b.velocity.y === 0 ? 1 : Math.sign(b.velocity.y);
                    Body.applyForce(b, b.position, {x: boostX * 0.0005, y: boostY * 0.0005});
                }
            });
        }
    },

    drawLaser: function() {
        const ctx = this.render.context;
        const emitter = this.specialVars.emitter;
        const mirror = this.specialVars.mirror;
        const target = this.specialVars.targetBox;
        if(!emitter || !mirror || !target) return;

        ctx.save();
        const start = { x: emitter.position.x, y: emitter.position.y };
        const end = { x: start.x + 3000, y: start.y }; 
        
        const length = 250 / 2;
        const mX1 = mirror.position.x - Math.cos(mirror.angle) * length;
        const mY1 = mirror.position.y - Math.sin(mirror.angle) * length;
        const mX2 = mirror.position.x + Math.cos(mirror.angle) * length;
        const mY2 = mirror.position.y + Math.sin(mirror.angle) * length;

        const hit = getIntersection(start, end, {x: mX1, y: mY1}, {x: mX2, y: mY2});
        
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);

        let isHit = false;

        if(hit) {
            ctx.lineTo(hit.x, hit.y);
            const normal = Math.atan2(mY2 - mY1, mX2 - mX1) + Math.PI/2;
            const reflectAngle = 2 * normal - 0 - Math.PI; 
            const reflectEnd = { x: hit.x + Math.cos(reflectAngle) * 3000, y: hit.y + Math.sin(reflectAngle) * 3000 };
            
            const targetHit = Query.ray([target], hit, reflectEnd);
            if(targetHit.length > 0) {
                const finalHit = targetHit[0].supports[0] || targetHit[0].body.position;
                ctx.lineTo(finalHit.x, finalHit.y);
                isHit = true;
            } else {
                ctx.lineTo(reflectEnd.x, reflectEnd.y);
            }
        } else { 
            ctx.lineTo(end.x, end.y); 
        }

        ctx.strokeStyle = isHit ? '#00ffcc' : '#ff007f'; 
        ctx.lineWidth = 5; 
        ctx.shadowBlur = 15; 
        ctx.shadowColor = isHit ? '#00ffcc' : '#ff007f';
        ctx.stroke();
        ctx.restore();

        this.specialVars.laserHit = isHit;
    }
};

export default PhysicsCore;