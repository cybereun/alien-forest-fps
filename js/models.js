/* Original Blender models -> Three.js glTF runtime. No remote asset requests. */
(function () {
  'use strict';
  const sources = {};
  const loader = new THREE.GLTFLoader();
  const names = ['sentinel', 'sporetree', 'fern', 'basalt', 'rifle'];
  const status = document.getElementById('asset-status');
  let loaded = 0;
  const ready = Promise.all(names.map(async name => {
    const gltf = await loader.loadAsync(`assets/models/${name}.glb`);
    sources[name] = gltf.scene;
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.userData.sharedAsset = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => {
        if (m.emissive && m.emissive.getHex() !== 0) m.emissiveIntensity = 1.6;
        if (name === 'fern' || name === 'sporetree') m.side = THREE.DoubleSide;
      });
    });
    loaded++;
    if (status) status.textContent = `BLENDER ASSETS ${loaded} / ${names.length}`;
  })).then(() => {
    if (status) status.textContent = 'BLENDER MODELS · LOCAL ASSETS · READY';
  });
  function clone(name, tint) {
    if (!sources[name]) return null;
    const result = sources[name].clone(true);
    result.traverse(o => {
      if (!o.isMesh) return;
      const customize = material => {
        const mat = material.clone();
        if (tint && mat.emissive && mat.emissive.getHex() !== 0) {
          mat.color.setHex(tint); mat.emissive.setHex(tint);
        }
        return mat;
      };
      o.material = Array.isArray(o.material) ? o.material.map(customize) : customize(o.material);
    });
    return result;
  }
  function robot(enemy, spec) {
    if (!['scout', 'heavy', 'boss'].includes(enemy.type)) return;
    const model = clone('sentinel', spec.glow);
    if (!model) return;
    // Replaces only the old procedural body; health indicators are created afterward.
    enemy.root.children.slice().forEach(child => enemy.root.remove(child));
    enemy.hitMeshes = []; enemy.flashMaterials = []; enemy.animParts = {};
    const scale = enemy.isBoss ? 2.65 : enemy.type === 'heavy' ? 1.55 : 1;
    model.scale.setScalar(scale);
    model.traverse(o => {
      if (!o.isMesh) return;
      o.userData.enemyId = enemy.id;
      o.userData.isCrit = /weakpoint|Head/.test(o.name);
      enemy.hitMeshes.push(o);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { if (m.emissive && m.emissive.getHex() === 0) enemy.flashMaterials.push(m); });
    });
    enemy.animParts.legL = model.getObjectByName('LegL');
    enemy.animParts.legR = model.getObjectByName('LegR');
    enemy.hpBarY = 3.75 * scale;
    enemy.root.add(model);
    if (enemy.isBoss) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, .055, 6, 64),
        new THREE.MeshBasicMaterial({color:0x70edff,transparent:true,opacity:.65}));
      ring.position.y = 5.6; enemy.root.add(ring); enemy.animParts.shieldRing = ring;
      // Hornlike shoulder armor makes the command unit readable at distance.
      for (const sign of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(.5, 2.8, 4), new THREE.MeshStandardMaterial({color:0x3c334b,metalness:.8,roughness:.3}));
        fin.position.set(sign * 2.25, 7.4, -.2); fin.rotation.z = -sign*.3;
        fin.userData = {enemyId:enemy.id,isCrit:false}; enemy.hitMeshes.push(fin); enemy.root.add(fin);
      }
    }
  }
  function forest(world, cfg) {
    const rand = (() => { let s = cfg.id * 2047; return () => { s=(Math.imul(1664525,s)+1013904223)|0; return (s>>>0)/4294967296; }; })();
    const placements = [];
    for (let i=0; i<420; i++) {
      const angle=rand()*Math.PI*2, dist=7+Math.sqrt(rand())*74;
      const x=Math.cos(angle)*dist, z=Math.sin(angle)*dist;
      placements.push({x,z,y:world.getTerrainHeight(x,z)-.04,rotation:rand()*Math.PI*2,scale:.6+rand()*1.5});
    }
    const fern=sources.fern; fern.updateMatrixWorld(true);
    const matrix=new THREE.Matrix4(), obj=new THREE.Object3D();
    fern.traverse(part => {
      if (!part.isMesh) return;
      const mat=part.material.clone();
      if (cfg.id===2) { mat.color.multiply(new THREE.Color(1,.6,.55)); }
      if (cfg.id===3) { mat.color.multiply(new THREE.Color(.6,.65,1)); }
      const batch=new THREE.InstancedMesh(part.geometry,mat,placements.length);
      batch.userData.sharedAsset=true; batch.receiveShadow=true;
      placements.forEach((p,i)=>{
        obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.rotation,0);obj.scale.setScalar(p.scale);obj.updateMatrix();
        matrix.multiplyMatrices(obj.matrix,part.matrixWorld);batch.setMatrixAt(i,matrix);
      });
      batch.instanceMatrix.needsUpdate=true; world.group.add(batch);
    });
    for (let i=0;i<24;i++) {
      const a=rand()*Math.PI*2,r=12+rand()*64,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const rock=clone('basalt');rock.position.set(x,world.getTerrainHeight(x,z)-.1,z);
      rock.rotation.y=a;rock.scale.setScalar(.7+rand()*1.1);world.group.add(rock);
      rock.traverse(o=>{if(o.isMesh)world.shootables.push(o);});
      world.colliders.push({x,z,radius:1.25,height:1.4});
    }
  }
  window.XenoAssets = {ready, clone, robot, forest, sources};
})();
