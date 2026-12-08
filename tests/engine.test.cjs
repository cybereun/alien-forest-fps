const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const THREE=require('../vendor/three.min.js');
function engine(){
  const window={SoundEngine:new Proxy({},{get:()=>()=>{}}),XenoAssets:{clone:()=>null,robot:()=>{}},ProceduralTextures:{createMetalTexture:()=>new THREE.Texture()}};
  const context=vm.createContext({window,THREE,Math,setTimeout:()=>0,clearTimeout:()=>{}});
  for(const file of ['world','weapons','enemies'])vm.runInContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),context);
  return window;
}
test('all three stages have bounded objectives and final boss only in stage 3',()=>{
  const {STAGE_CONFIGS:c}=engine();assert.deepEqual(Object.keys(c),['1','2','3']);
  assert.deepEqual(Object.values(c).map(x=>x.targetKills),[10,14,12]);
  assert.deepEqual(Object.values(c).map(x=>x.hasBoss),[false,false,true]);
  for(const s of Object.values(c))assert.ok(Math.abs(Object.values(s.enemyWeights).reduce((a,b)=>a+b,0)-1)<.001);
});
test('all four weapons fire, enforce cooldown, reload and cycle',()=>{
  const e=engine(),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera();scene.add(cam);
  const weapons=new e.WeaponSystem(cam,scene);
  for(let i=0;i<4;i++){
    weapons.selectWeapon(i);weapons.update(.2,false,false,false);
    const before=weapons.current.ammo;assert.equal(weapons.canFire(),true);
    weapons.consumeShot();assert.equal(weapons.current.ammo,before-1);assert.equal(weapons.canFire(),false);
    assert.equal(weapons.startReload(),true);weapons.update(3,false,false,false);
    assert.equal(weapons.current.ammo,weapons.current.magSize);assert.equal(weapons.isReloading,false);
  }
  weapons.cycleWeapon(1);assert.equal(weapons.currentIndex,0);
  weapons.update(.1,false,false,true);assert.equal(weapons.holder.visible,false);
});
function manager(){const e=engine(),scene=new THREE.Scene(),world={getTerrainHeight:()=>0,colliders:[],shootables:[],arenaRadius:86};return {mgr:new e.EnemyManager(scene,world),world,scene};}
test('every enemy can take damage; boss shield absorbs before health',()=>{
  const {mgr}=manager();
  for(const type of ['scout','stalker','hover','heavy','boss']){
    const enemy=mgr.spawnEnemy(type,new THREE.Vector3(),{x:20,z:20});const hp=enemy.hp;
    mgr.damageEnemy(enemy,30,false,null);
    if(type==='boss'){assert.equal(enemy.hp,hp);assert.equal(enemy.shield,420);}else assert.equal(enemy.hp,hp-30);
    const killed=mgr.damageEnemy(enemy,10000,true,null);assert.equal(killed.killed,true);
    assert.equal(mgr.getEnemyById(enemy.id),null);assert.equal(enemy.dead,true);
  }
});
test('fast incoming projectile is blocked by swept collision with cover',()=>{
  const {mgr,world,scene}=manager();
  const wall=new THREE.Mesh(new THREE.BoxGeometry(4,4,.2),new THREE.MeshBasicMaterial());wall.position.set(0,2,-1);scene.add(wall);scene.updateMatrixWorld(true);world.shootables.push(wall);
  const bullet=new THREE.Mesh(new THREE.SphereGeometry(.1),new THREE.MeshBasicMaterial());bullet.position.set(0,2,0);scene.add(bullet);
  mgr.enemyProjectiles.push({mesh:bullet,vel:new THREE.Vector3(0,0,-100),damage:20,life:3});let damage=0;
  mgr.update(.03,0,new THREE.Vector3(0,2,-3),new THREE.PerspectiveCamera(),n=>damage+=n,()=>{});
  assert.equal(damage,0);assert.equal(mgr.enemyProjectiles.length,0);
});
test('five Blender exports are valid embedded glTF and retain animation pivots',()=>{
  for(const name of ['sentinel','sporetree','fern','basalt','rifle']){
    const data=fs.readFileSync(path.join(root,'assets/models',name+'.glb'));
    assert.equal(data.toString('utf8',0,4),'glTF');assert.equal(data.readUInt32LE(4),2);assert.equal(data.readUInt32LE(8),data.length);
    const json=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
    assert.ok(json.meshes.length>0);assert.ok(json.materials.length>0);assert.ok(json.buffers.every(b=>!b.uri));
    if(name==='sentinel')for(const node of ['LegL','LegR'])assert.ok(json.nodes.some(n=>n.name===node));
    if(name==='fern')assert.ok(json.meshes.length<=2,'instanced ground foliage should use at most two batches');
  }
});
