/* Atmospheric lighting and a restrained optical bloom. F2 toggles performance mode. */
(function () {
  window.XenoPresentation = function(renderer, scene, camera) {
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene,camera));
    const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.28,.45,1.15);
    composer.addPass(bloom);
    let performanceMode=false;
    const status=document.getElementById('graphics-status');
    function show(){if(status)status.textContent=performanceMode?'PERFORMANCE · F2':'CINEMATIC · F2';}
    window.addEventListener('keydown',e=>{
      if(e.code!=='F2'||e.repeat)return;e.preventDefault();performanceMode=!performanceMode;
      renderer.shadowMap.enabled=!performanceMode;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,performanceMode?1:1.5));
      composer.setPixelRatio(renderer.getPixelRatio());show();
    });
    show();
    return {
      render(){if(performanceMode)renderer.render(scene,camera);else composer.render();},
      resize(w,h){composer.setSize(w,h);},
    };
  };
})();
