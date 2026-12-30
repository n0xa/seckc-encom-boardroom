var THREE = require('three'),
    utils = require('./utils');

var vertexShader = [
    "#define PI 3.141592653589793238462643",
    "#define DISTANCE 500.0",
    "attribute float myStartTime;",
    "attribute float myStartLat;",
    "attribute float myStartLon;",
    "attribute float altitude;",
    "attribute float aActive;",
    "uniform float currentTime;",
    "uniform vec3 color;",
    "varying vec4 vColor;",
    "",
    "vec3 getPos(float lat, float lon)",
    "{",
    "   if (lon < -180.0){",
    "      lon = lon + 360.0;",
    "   }",
    "   float phi = (90.0 - lat) * PI / 180.0;",
    "   float theta = (180.0 - lon) * PI / 180.0;",
    "   float x = DISTANCE * sin(phi) * cos(theta) * altitude;",
    "   float y = DISTANCE * cos(phi) * altitude;",
    "   float z = DISTANCE * sin(phi) * sin(theta) * altitude;",
    "   return vec3(x, y, z);",
    "}",
    "",
    "void main()",
    "{",
    "   float dt = currentTime - myStartTime;",
    "   if (dt < 0.0){",
    "      dt = 0.0;",
    "   }",
    "   if (dt > 0.0 && aActive > 0.0) {",
    "      dt = mod(dt,1500.0);",
    "   }",
    "   float opacity = 1.0 - dt/ 1500.0;",
    "   if (dt == 0.0 || aActive == 0.0){",
    "      opacity = 0.0;",
    "   }",
    "   vec3 newPos = getPos(myStartLat, myStartLon - ( dt / 50.0));",
    "   vColor = vec4( color, opacity );", //     set color associated to vertex; use later in fragment shader.
    "   vec4 mvPosition = modelViewMatrix * vec4( newPos, 1.0 );",
    "   gl_PointSize = 2.5 - (dt / 1500.0);",
    "   gl_Position = projectionMatrix * mvPosition;",
    "}"
].join("\n");

var fragmentShader = [
    "varying vec4 vColor;",     
    "void main()", 
    "{",
    "   gl_FragColor = vColor;", 
    "   float depth = gl_FragCoord.z / gl_FragCoord.w;",
    "   float fogFactor = smoothstep(1500.0, 1800.0, depth );",
    "   vec3 fogColor = vec3(0.0);",
    "   gl_FragColor = mix( vColor, vec4( fogColor, gl_FragColor.w), fogFactor );",

    "}"
].join("\n");

var SmokeProvider = function(scene, _opts){

    /* options that can be passed in */
    var opts = {
        smokeCount: 5000,
        smokePerPin: 30,
        smokePerSecond: 20
    }

    if(_opts){
        for(var i in opts){
            if(_opts[i] !== undefined){
                opts[i] = _opts[i];
            }
        }
    }

    this.opts = opts;

    this.positions = new Float32Array(opts.smokeCount * 3);
    this.myStartTime = new Float32Array(opts.smokeCount);
    this.myStartLat = new Float32Array(opts.smokeCount);
    this.myStartLon = new Float32Array(opts.smokeCount);
    this.altitudes = new Float32Array(opts.smokeCount);
    this.actives = new Float32Array(opts.smokeCount);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('myStartTime', new THREE.BufferAttribute(this.myStartTime, 1));
    this.geometry.setAttribute('myStartLat', new THREE.BufferAttribute(this.myStartLat, 1));
    this.geometry.setAttribute('myStartLon', new THREE.BufferAttribute(this.myStartLon, 1));
    this.geometry.setAttribute('altitude', new THREE.BufferAttribute(this.altitudes, 1));
    this.geometry.setAttribute('aActive', new THREE.BufferAttribute(this.actives, 1));

    this.uniforms = {
        currentTime: { value: 0.0},
        color: { value: new THREE.Color("#aaa")},
    }

    var material = new THREE.ShaderMaterial( {
        uniforms:       this.uniforms,
        vertexShader:   vertexShader,
        fragmentShader: fragmentShader,
        transparent:    true
    });

    this.smokeIndex = 0;
    this.totalRunTime = 0;

    scene.add( new THREE.Points( this.geometry, material));

};

SmokeProvider.prototype.setFire = function(lat, lon, altitude){

    var point = utils.mapPoint(lat, lon);

    /* add the smoke */
    var startSmokeIndex = this.smokeIndex;

    for(var i = 0; i< this.opts.smokePerPin; i++){
        this.positions[this.smokeIndex*3] = point.x * altitude;
        this.positions[this.smokeIndex*3+1] = point.y * altitude;
        this.positions[this.smokeIndex*3+2] = point.z * altitude;
        this.myStartTime[this.smokeIndex] = this.totalRunTime + (1000*i/this.opts.smokePerSecond + 1500);
        this.myStartLat[this.smokeIndex] = lat;
        this.myStartLon[this.smokeIndex] = lon;
        this.altitudes[this.smokeIndex] = altitude;
        this.actives[this.smokeIndex] = 1.0;

        this.smokeIndex++;
        this.smokeIndex = this.smokeIndex % this.opts.smokeCount;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.myStartTime.needsUpdate = true;
    this.geometry.attributes.myStartLat.needsUpdate = true;
    this.geometry.attributes.myStartLon.needsUpdate = true;
    this.geometry.attributes.altitude.needsUpdate = true;
    this.geometry.attributes.aActive.needsUpdate = true;


    return startSmokeIndex;

};

SmokeProvider.prototype.extinguish = function(index){
    for(var i = 0; i< this.opts.smokePerPin; i++){
        this.actives[(i + index) % this.opts.smokeCount] = 0.0;
    }
    this.geometry.attributes.aActive.needsUpdate = true;
};

SmokeProvider.prototype.changeAltitude = function(altitude, index){
    for(var i = 0; i< this.opts.smokePerPin; i++){
        this.altitudes[(i + index) % this.opts.smokeCount] = altitude;
    }
    this.geometry.attributes.altitude.needsUpdate = true;

};

SmokeProvider.prototype.tick = function(totalRunTime){
    this.totalRunTime = totalRunTime;
    this.uniforms.currentTime.value = this.totalRunTime;
};

module.exports =  SmokeProvider;
