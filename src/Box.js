var THREE = require("three"),
    Utils = require("./Utils"),
    pushercolor = require("pusher.color");

var createSideCanvas = function(){

    var sideCanvas =  Utils.renderToCanvas(200, 100, function(ctx){


        var gradient = ctx.createLinearGradient(0, -100, 0, 100);
        gradient.addColorStop(0, "#fff");
        gradient.addColorStop(1, "transparent");
        ctx.fillStyle = gradient;
        ctx.fillRect(0,0,200, 100);

    }.bind(this));

    // this.container.appendChild( sideCanvas );

    return sideCanvas;

};

// parse "rrggbb" (no leading #) into raw {r,g,b} floats in 0..1,
// bypassing three's color management so vertex colors match the
// pre-r152 behavior of this app (values go straight to the shader)
var parseHexRGB = function(hex){
    return {
        r: parseInt(hex.substr(0,2), 16) / 255,
        g: parseInt(hex.substr(2,2), 16) / 255,
        b: parseInt(hex.substr(4,2), 16) / 255
    };
};

var Box = function(opts){

    // create the webgl context, renderer and camera
    if(opts.containerId){
        this.container = document.getElementById(opts.containerId);
        this.width = this.container.clientWidth - 5;
        this.height = this.container.clientHeight - 5;
    } else {
        this.container = document.createElement( 'div' );
        this.container.width = this.width;
        this.container.height = this.height;
        document.body.appendChild( this.container );
    }

    this.cameraDistance = 75;

    this.trackers = [];
    this.trackerBalls = [];

    this.renderer = new THREE.WebGLRenderer( { antialias : true } );
    this.renderer.setSize( this.width, this.height);
    this.container.appendChild( this.renderer.domElement );


    this.camera = new THREE.PerspectiveCamera( 50, this.width / this.height, 1, 500 );
    this.camera.position.z = this.cameraDistance;

    this.cameraAngle=(Math.PI * 2) * .5;

    this.boxWidth = 50;
    this.boxHeight = 20;
    this.boxDepth = 50;

    this.scene = new THREE.Scene();

    this.scene.fog = new THREE.Fog( 0x000000, this.cameraDistance-200, this.cameraDistance+550 );

    /* tracker */
    var tracker = {};

    // max vertex count: 7 tracker lines, each pushing at most 4 vertices (2 pairs)
    var maxTrackerVertices = 32;
    var trackerPositions = new Float32Array(maxTrackerVertices * 3);

    this.trackerGeometry = new THREE.BufferGeometry();
    this.trackerGeometry.setAttribute('position', new THREE.BufferAttribute(trackerPositions, 3));
    this.trackerVertexCount = 0;

    var trackerMaterial = new THREE.LineBasicMaterial({
        color: 0xFFFFFF,
        opacity: .3,
        transparent: true
    });

    var trackerBallCanvas = Utils.renderToCanvas(10, 10, function(ctx){
        ctx.beginPath();
        ctx.fillStyle = "#aaa";
        ctx.arc(5,5,3,0, 2* Math.PI, true);
        ctx.closePath();
        ctx.fill();

    });
    this.trackerBallTexture = new THREE.Texture(trackerBallCanvas);
    this.trackerBallTexture.colorSpace = THREE.SRGBColorSpace;
    this.trackerBallTexture.needsUpdate = true;

    this.trackerBallMaterial = new THREE.SpriteMaterial({map: this.trackerBallTexture,
                                                        opacity: 0,
                                                        depthTest: false});

    var forwardToBackCount = 0;

    var pushTrackerVert = function(x, y, z){
        var n = this.trackerVertexCount;
        trackerPositions[n*3] = x;
        trackerPositions[n*3+1] = y;
        trackerPositions[n*3+2] = z;
        this.trackerVertexCount++;
    }.bind(this);

    for(var i = 0; i< 7; i++){
        var trackerX = Math.random() * this.boxWidth - this.boxWidth/2;
        var trackerY = Math.floor(.5 + Math.random()) * this.boxHeight;
        var trackerZ = Math.random() * this.boxDepth - this.boxDepth/2;
        var randSeed = Math.random();
        var randSeed2 = Math.random() + .3;
        var randSeed3 = Math.random();


        if(Math.random() < .5 && forwardToBackCount < 5){
            // x axis

            forwardToBackCount++;

            pushTrackerVert(trackerX, trackerY, this.boxDepth/2);
            pushTrackerVert(trackerX, trackerY, -this.boxDepth/2);

            var ball = new THREE.Sprite(this.trackerBallMaterial);
            ball.position.set(10,10,10);
            ball.scale.set(1,1);
            this.scene.add(ball);
            this.trackerBalls.push(ball);

            this.trackers.push({
                update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                    return function(time){
                        var posTime = Math.max(time, 3000);
                        arr[(a-2)*3] = Math.max(-w*rand3/2,Math.min(w*rand3/2, w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                        arr[(a-2)*3+2] = Utils.sCurve(Math.min(1, time/2000)) * d/2;
                        arr[(a-1)*3] = Math.max(-w*rand3/2,Math.min(w*rand3/2, w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                        arr[(a-1)*3+2] = -Utils.sCurve(Math.min(1, time/2000)) * d/2;
                        geo.attributes.position.needsUpdate = true;

                        balls[l-1].position.set(arr[(a-2)*3], arr[(a-2)*3+1], arr[(a-2)*3+2]);

                    }
                })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth, this.boxHeight,randSeed, randSeed2, randSeed3)
            });

            if(Math.random() < .3){

                pushTrackerVert(trackerX, this.boxHeight, this.boxDepth/2);
                pushTrackerVert(trackerX, 0, this.boxDepth/2);

                var ball = new THREE.Sprite(this.trackerBallMaterial);
                ball.position.set(10,10,10);
                ball.scale.set(1,1);
                this.scene.add(ball);
                this.trackerBalls.push(ball);

                this.trackers.push({
                    update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                        return function(time){
                            var posTime = Math.max(time, 3000);
                            arr[(a-2)*3] = Math.max(-w*rand3/2,Math.min(w*rand3/2,w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                            arr[(a-2)*3+1] = Utils.sCurve(Math.min(1, time/2000)) * h/2 + h/2;
                            arr[(a-1)*3] = Math.max(-w*rand3/2, Math.min(w*rand3/2,w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                            arr[(a-1)*3+1] = h/2 -Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            geo.attributes.position.needsUpdate = true;

                            balls[l-1].position.set(arr[(a-2)*3], arr[(a-2)*3+1], arr[(a-2)*3+2]);

                        }
                    })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth,this.boxHeight, randSeed, randSeed2, randSeed3)
                });

            }  else if(Math.random() > .7){
                pushTrackerVert(trackerX, this.boxHeight, -this.boxDepth/2);
                pushTrackerVert(trackerX, 0, -this.boxDepth/2);

                var ball = new THREE.Sprite(this.trackerBallMaterial);
                ball.position.set(10,10,10);
                ball.scale.set(1,1);
                this.scene.add(ball);
                this.trackerBalls.push(ball);

                this.trackers.push({
                    update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                        return function(time){
                            var posTime = Math.max(time, 3000);
                            arr[(a-2)*3] = Math.max(-w*rand3/2,Math.min(w*rand3/2,w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                            arr[(a-2)*3+1] = Utils.sCurve(Math.min(1, time/2000)) * h/2 + h/2;
                            arr[(a-1)*3] = Math.max(-w*rand3/2, Math.min(w*rand3/2,w * Math.cos(rand2 * (rand * w + posTime/1000)) / 2));
                            arr[(a-1)*3+1] = h/2-Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            geo.attributes.position.needsUpdate = true;

                            balls[l-1].position.set(arr[(a-2)*3], 0, arr[(a-2)*3+2]);

                        }
                    })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth, this.boxHeight, randSeed, randSeed2, randSeed3)
                });

            }

        } else {
            // y axis
            pushTrackerVert(this.boxWidth/2, trackerY, trackerZ);
            pushTrackerVert(-this.boxWidth/2, trackerY, trackerZ);

            var ball = new THREE.Sprite(this.trackerBallMaterial);
            ball.position.set(10,10,10);
            ball.scale.set(1,1);
            this.scene.add(ball);
            this.trackerBalls.push(ball);

            this.trackers.push({
                update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                    return function(time){
                        var posTime = Math.max(time, 3000);
                        arr[(a-2)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + posTime/1000)) / 2));
                        arr[(a-1)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + posTime/1000)) / 2));
                        arr[(a-2)*3] = Utils.sCurve(Math.min(1, time/2000)) * w/2;
                        arr[(a-1)*3] = -Utils.sCurve(Math.min(1, time/2000)) * w/2
                        geo.attributes.position.needsUpdate = true;

                        balls[l-1].position.set(arr[(a-2)*3], arr[(a-2)*3+1], arr[(a-2)*3+2]);
                    }
                })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth, this.boxHeight, randSeed, randSeed2, randSeed3)
            });

            if(Math.random() < .3){

                pushTrackerVert(this.boxWidth/2, this.boxHeight, trackerZ);
                pushTrackerVert(this.boxWidth/2, 0, trackerZ);

                var ball = new THREE.Sprite(this.trackerBallMaterial);
                ball.position.set(10,10,10);
                ball.scale.set(1,1);
                this.scene.add(ball);
                this.trackerBalls.push(ball);

                this.trackers.push({
                    update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                        return function(time){
                            var posTime = Math.max(time, 3000);
                            arr[(a-2)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + posTime/1000)) / 2));
                            arr[(a-1)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + posTime/1000)) / 2));
                            arr[(a-2)*3+1] = h/2 + Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            arr[(a-1)*3+1] = h/2 - Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            geo.attributes.position.needsUpdate = true;

                            balls[l-1].position.set(arr[(a-2)*3], arr[(a-2)*3+1], arr[(a-2)*3+2]);
                        }
                    })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth, this.boxHeight, randSeed, randSeed2, randSeed3)
                });

            }  else if(Math.random() > .7){
                pushTrackerVert(-this.boxWidth/2, this.boxHeight, trackerZ);
                pushTrackerVert(-this.boxWidth/2, 0, trackerZ);

                var ball = new THREE.Sprite(this.trackerBallMaterial);
                ball.position.set(10,10,10);
                ball.scale.set(1,1);
                this.scene.add(ball);
                this.trackerBalls.push(ball);

                this.trackers.push({
                    update: (function(geo, arr, a, balls, l, w, d, h, rand, rand2, rand3){
                        return function(time){
                            var posTime = Math.max(time, 3000);
                            arr[(a-2)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + time/1000)) / 2));
                            arr[(a-1)*3+2] = Math.max(-d*rand3/2, Math.min(d*rand3/2, d * Math.cos(rand2 * (rand * d + time/1000)) / 2));
                            arr[(a-2)*3+1] = h/2 + Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            arr[(a-1)*3+1] = h/2 - Utils.sCurve(Math.min(1, time/2000)) * h/2;
                            geo.attributes.position.needsUpdate = true;

                            balls[l-1].position.set(arr[(a-2)*3], arr[(a-2)*3+1], arr[(a-2)*3+2]);
                        }
                    })(this.trackerGeometry, trackerPositions, this.trackerVertexCount, this.trackerBalls, this.trackerBalls.length, this.boxWidth, this.boxDepth, this.boxHeight, randSeed, randSeed2, randSeed3)
                });

            }
        }

    }


    this.trackerGeometry.setDrawRange(0, this.trackerVertexCount);
    this.scene.add(new THREE.LineSegments(this.trackerGeometry, trackerMaterial));

    /* sides of box */

    var boxTexture = new THREE.Texture(createSideCanvas.call(this));
    boxTexture.colorSpace = THREE.SRGBColorSpace;
    boxTexture.needsUpdate = true;

    this.sideMaterial = new THREE.MeshBasicMaterial({
        map : boxTexture,
        transparent: true,
        opacity: 0
    });

    this.sideMaterial.side = THREE.DoubleSide;

    var face1 = new THREE.PlaneGeometry(this.boxWidth,this.boxHeight/4,1,1);
    var face2 = new THREE.PlaneGeometry(this.boxWidth,this.boxHeight/4,1,1);
    var face3 = new THREE.PlaneGeometry(this.boxDepth,this.boxHeight/4,1,1);
    var face4 = new THREE.PlaneGeometry(this.boxDepth,this.boxHeight/4,1,1);


    var mesh1 = new THREE.Mesh(face1, this.sideMaterial);
    var mesh2 = new THREE.Mesh(face2, this.sideMaterial);
    var mesh3 = new THREE.Mesh(face3, this.sideMaterial);
    var mesh4 = new THREE.Mesh(face4, this.sideMaterial);

    mesh1.position = {x: 0, y: 7*this.boxHeight/8, z: this.boxDepth/2};
    mesh2.position = {x: 0, y: 7*this.boxHeight/8, z: -this.boxDepth/2};
    mesh3.position = {x: -this.boxWidth/2, y: 7*this.boxHeight/8, z: 0};
    mesh4.position = {x: this.boxWidth/2, y: 7*this.boxHeight/8, z: 0};
    mesh3.rotateY(Math.PI/2);
    mesh4.rotateY(Math.PI/2);

    this.scene.add(mesh1);
    this.scene.add(mesh2);
    this.scene.add(mesh3);
    this.scene.add(mesh4);

    // create particle system
    var particleCount = this.boxWidth * this.boxDepth;
    var particlePositions = new Float32Array(particleCount * 3);
    var particleColorsData = new Float32Array(particleCount * 3);
    var particleOpacities = new Float32Array(particleCount);

    this.particleGeometry = new THREE.BufferGeometry();
    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    this.particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColorsData, 3));
    this.particleGeometry.setAttribute('opacity', new THREE.BufferAttribute(particleOpacities, 1));

    this.particleVertexShader = [
        "attribute float opacity;",
        "varying vec4 vColor;",
        "void main()",
        "{",
        "vColor = vec4( color, opacity );", //     set color associated to vertex; use later in fragment shader.
        "vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );",
        "gl_PointSize = 1.0;",
        "gl_Position = projectionMatrix * mvPosition;",
        "}"
    ].join("\n");

    this.particleFragmentShader = [
        "varying vec4 vColor;",     
        "void main()", 
        "{",
        "gl_FragColor = vColor;",
        "}"
    ].join("\n");

    this.shaderMaterial = new THREE.ShaderMaterial( {
        uniforms:       {},
        vertexShader:   this.particleVertexShader,
        fragmentShader: this.particleFragmentShader,
        transparent:    true,
        vertexColors:   true
    });


    for(var i = 0; i< particleCount; i++){
        var x = i % this.boxWidth - this.boxWidth/2;
        var z = (Math.floor(i / this.boxDepth) -this.boxDepth/2 );
        particlePositions[i*3] = x;
        particlePositions[i*3+1] = (this.boxHeight)*Math.sin(x/8)*Math.cos(z/8) * (((this.boxDepth/2)-Math.abs(x))/this.boxWidth/2) * ((this.boxDepth/2-Math.abs(z))/this.boxDepth/2);
        particlePositions[i*3+2] = z;
        particleColorsData[i*3] = 0;
        particleColorsData[i*3+1] = 238/255;
        particleColorsData[i*3+2] = 238/255;
        particleOpacities[i] = 0.0;
    }

    this.particleColors = [];

    for(var i = 0; i< 5; i++){
        this.particleColors.push(parseHexRGB(pushercolor("#00eeee").blend("#ffcc00", i/4).hex6()));
    }

    var particleSystem = new THREE.Points( this.particleGeometry, this.shaderMaterial);

    this.scene.add( particleSystem);

    // frame: 2 rows * 4 edges * 2 verts + 4 corner posts * 2 verts = 24 vertices
    var maxFrameVertices = 32;
    var framePositions = new Float32Array(maxFrameVertices * 3);

    this.frameGeometry = new THREE.BufferGeometry();
    this.frameGeometry.setAttribute('position', new THREE.BufferAttribute(framePositions, 3));
    this.frameVertexCount = 0;

    var frameMaterial = new THREE.LineBasicMaterial({
        color: 0xFFFFFF,
        opacity: .5,
        transparent: true
    });

    this.frameSegments = [];

    var pushFrameVert = function(x, y, z){
        var n = this.frameVertexCount;
        framePositions[n*3] = x;
        framePositions[n*3+1] = y;
        framePositions[n*3+2] = z;
        this.frameVertexCount++;
        return n;
    }.bind(this);

    var addFrameAnimation = function(vertIndex, start, end, startTime, endTime){

        this.frameSegments.push({
            vertIndex: vertIndex,
            positions: framePositions,
            startTime: 1000 + startTime + start[1] * 200,
            endTime: 1000 + endTime + start[1] * 200,
            func: function(t){
                return {x: start[0] + (end[0]-start[0])*(t/(endTime-startTime)),
                    y: start[1] + (end[1]-start[1])*(t/(endTime-startTime)),
                    z: start[2] + (end[2]-start[2])*(t/(endTime-startTime))
                };
            }
        });

    }

    for(var i = 0; i < 2; i++){
        var v0 = pushFrameVert(this.boxWidth/2, i*2 - 2, this.boxDepth/2);
        pushFrameVert(this.boxWidth/2, i*2 - 2, this.boxDepth/2);

        addFrameAnimation.call(this, v0, [this.boxWidth/2, i*2 - 2, this.boxDepth/2], [this.boxWidth/2, i*2 - 2, -this.boxDepth/2], 0, 1000);

        var v1 = pushFrameVert(this.boxWidth/2, i*2 -2, -this.boxDepth/2);
        pushFrameVert(this.boxWidth/2, i*2 - 2, -this.boxDepth/2);

        addFrameAnimation.call(this, v1, [this.boxWidth/2, i*2 - 2, -this.boxDepth/2], [-this.boxWidth/2, i*2 - 2, -this.boxDepth/2], 500, 1500);

        var v2 = pushFrameVert(-this.boxWidth/2, i*2 - 2, -this.boxDepth/2);
        pushFrameVert(-this.boxWidth/2, i*2 - 2, -this.boxDepth/2);

        addFrameAnimation.call(this, v2, [-this.boxWidth/2, i*2 - 2, -this.boxDepth/2], [-this.boxWidth/2, i*2 - 2, this.boxDepth/2], 1000, 2000);

        var v3 = pushFrameVert(-this.boxWidth/2, i*2 - 2, this.boxDepth/2);
        pushFrameVert(-this.boxWidth/2, i*2 - 2, this.boxDepth/2);

        addFrameAnimation.call(this, v3, [-this.boxWidth/2, i*2 - 2, this.boxDepth/2], [this.boxWidth/2, i*2 - 2, this.boxDepth/2], 1500, 2500);

    }

    var v4 = pushFrameVert(this.boxWidth/2, -2, this.boxDepth/2);
    pushFrameVert(this.boxWidth/2, -2, this.boxDepth/2);
    addFrameAnimation.call(this, v4, [this.boxWidth/2, -2, this.boxDepth/2], [this.boxWidth/2, 0, this.boxDepth/2], 0, 500);

    var v5 = pushFrameVert(this.boxWidth/2, -2, -this.boxDepth/2);
    pushFrameVert(this.boxWidth/2, -2, -this.boxDepth/2);
    addFrameAnimation.call(this, v5, [this.boxWidth/2, -2, -this.boxDepth/2], [this.boxWidth/2, 0, -this.boxDepth/2], 500, 1000);

    var v6 = pushFrameVert(-this.boxWidth/2, -2, -this.boxDepth/2);
    pushFrameVert(-this.boxWidth/2, -2, -this.boxDepth/2);
    addFrameAnimation.call(this, v6, [-this.boxWidth/2, -2, -this.boxDepth/2], [-this.boxWidth/2, 0, -this.boxDepth/2], 1000, 1500);

    var v7 = pushFrameVert(-this.boxWidth/2, -2, this.boxDepth/2);
    pushFrameVert(-this.boxWidth/2, -2, this.boxDepth/2);
    addFrameAnimation.call(this, v7, [-this.boxWidth/2, -2, this.boxDepth/2], [-this.boxWidth/2, 0, this.boxDepth/2], 1500, 2000);

    this.frameGeometry.setDrawRange(0, this.frameVertexCount);

    var line = new THREE.LineSegments(this.frameGeometry, frameMaterial);

    this.scene.add(line);

};

Box.prototype.tick = function(){

    var startTime = 2000;
    var maxTime = 5000;

    if(!this.lastRenderDate){
        this.lastRenderDate = new Date();
    }

    if(!this.firstRenderDate){
        this.firstRenderDate = new Date();
    }

    var totalRunTime = new Date() - this.firstRenderDate - startTime;

    if(totalRunTime < 0)
        return;

    var renderTime = new Date() - this.lastRenderDate;
    this.lastRenderDate = new Date();


    /* run intro animations */
    var percentComplete = Math.min(totalRunTime, maxTime - startTime) / (maxTime - startTime);

    if(!this.animationsDone){

        if(totalRunTime > maxTime){
            this.animationsDone = true;
            totalRunTime = maxTime;
        }


        /* do the frame */

        var framePositions = this.frameGeometry.attributes.position.array;

        for(var i = 0; i<this.frameSegments.length; i++){
            var fStartTime = this.frameSegments[i].startTime;
            var fEndTime = this.frameSegments[i].endTime;

            if(totalRunTime > fStartTime){
                var vertIndex = this.frameSegments[i].vertIndex;
                var func = this.frameSegments[i].func;

                var newPoint = func(Math.min(totalRunTime,fEndTime) - fStartTime);

                if(framePositions[vertIndex*3] !== newPoint.x || framePositions[vertIndex*3+1] !== newPoint.y || framePositions[vertIndex*3+2] !== newPoint.z){
                    framePositions[vertIndex*3] = newPoint.x;
                    framePositions[vertIndex*3+1] = newPoint.y;
                    framePositions[vertIndex*3+2] = newPoint.z;

                    this.frameGeometry.attributes.position.needsUpdate = true;
                }

            }
        } 


        /* do the sides */

        this.trackerBallMaterial.opacity = Utils.sCurve(percentComplete);

        if(totalRunTime > 1000){
            this.sideMaterial.opacity = Math.pow((Math.min(totalRunTime, maxTime)-1000) / (maxTime-1000), 2);
        }
    }

    /* move the lines */

    for(var i = 0; i< this.trackers.length; i++){
        this.trackers[i].update(totalRunTime);
    }

    /* move the particles inside */

    var particlePositions = this.particleGeometry.attributes.position.array;
    var particleColorsData = this.particleGeometry.attributes.color.array;
    var particleOpacities = this.particleGeometry.attributes.opacity.array;
    var particleCount = particlePositions.length / 3;

    for(var i = 0; i< particleCount; i++){
        var x = (i %this.boxWidth) - this.boxWidth/2;
        var z = (Math.floor(i / this.boxDepth) -this.boxDepth/2 );
        var y = Math.sin(Math.PI * 2 * (((totalRunTime / 100) % this.boxHeight)/this.boxHeight)) * this.boxHeight * Math.sin(x/8)*Math.cos(z/8) * (((this.boxWidth/2)-Math.abs(x))/(this.boxWidth/2)) * (((this.boxDepth/2)-Math.abs(z))/(this.boxDepth/2));

        var maxColors = this.particleColors.length - 1;

        particlePositions[i*3] = x;
        particlePositions[i*3+1] = y;
        particlePositions[i*3+2] = z;

        // fix that 36...
        if(!this.animationsDone){
            particleOpacities[i] = Math.min(1,(36 - Math.sqrt(Math.pow(x,2) + Math.pow(z,2)))/36 * Utils.sCurve(percentComplete) + Math.max(y,0)/10);
        }
        var c = this.particleColors[Math.min(maxColors,Math.max(0,Math.floor(y)))];
        particleColorsData[i*3] = c.r;
        particleColorsData[i*3+1] = c.g;
        particleColorsData[i*3+2] = c.b;
    }
    if(!this.animationsDone){
        this.particleGeometry.attributes.opacity.needsUpdate = true;
    }
    this.particleGeometry.attributes.color.needsUpdate = true;
    this.particleGeometry.attributes.position.needsUpdate = true;



    var rotateCameraBy = (2 * Math.PI)/(20000/renderTime);

    this.cameraAngle += rotateCameraBy;

    this.camera.position.x = this.cameraDistance * Math.cos(this.cameraAngle);
    this.camera.position.y = this.cameraDistance/2;
    this.camera.position.z = this.cameraDistance * Math.sin(this.cameraAngle);
    this.camera.lookAt( this.scene.position );
    this.renderer.render( this.scene, this.camera );
};

module.exports = Box;