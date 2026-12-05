'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const notify = message => { $('notice').textContent = message; $('notice').hidden = !message; };
  if (!window.alphaTab) { notify('Não foi possível iniciar o leitor. Recarregue a página para tentar novamente.'); $('audio-status').textContent = 'Leitor indisponível'; return; }
  let api, selected = 0, zoom = 1, fileName = 'Estudo de demonstração', isDemo = true, loading = false;
  const time = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const setBusy = value => { loading = value; $('loading').hidden = !value; $('file').disabled = value; document.querySelectorAll('.open-file').forEach(b => b.disabled = value); };
  const updateAudio = () => { const ready = api.isReadyForPlayback; $('play').disabled = !ready; $('audio-status').textContent = ready ? 'Áudio pronto · clique em reproduzir' : 'Preparando o áudio…'; };
  const applySolo = () => { if (!api.score) return; api.score.tracks.forEach(t => api.changeTrackMute([t], $('solo').checked && t.index !== selected)); };
  const trackInfo = track => {
    const staff = track.staves.find(s => s.stringTuning?.tunings?.length) || track.staves[0];
    const tuning = staff?.stringTuning?.tunings || [];
    const names = ['Dó','Dó♯','Ré','Mi♭','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Si♭','Si'];
    $('track-info').textContent = tuning.length ? `${tuning.length} cordas · ${[...tuning].reverse().map(n => names[n % 12]).join(' · ')}` : 'Instrumento sem tablatura de cordas';
    if (!tuning.length && $('view').value === '3') { $('view').value = '2'; applyView(); }
  };
  const applyView = () => { api.settings.display.staveProfile = Number($('view').value); api.settings.display.scale = zoom; api.updateSettings(); api.render(); };
  const chooseTrack = index => {
    selected = index; api.renderTracks([api.score.tracks[index]]);
    document.querySelectorAll('.track').forEach((b,i) => { b.classList.toggle('active',i === index); b.setAttribute('aria-pressed',String(i === index)); });
    trackInfo(api.score.tracks[index]); applySolo();
  };
  try {
    api = new alphaTab.AlphaTabApi($('sheet'), {
      core: { fontDirectory: new URL('vendor/font/', document.baseURI).href, scriptFile: new URL('vendor/alphaTab.min.js', document.baseURI).href },
      display: { staveProfile: alphaTab.StaveProfile.Tab, scale: 1, padding: [12,20,12,20] },
      player: { enablePlayer: true, soundFont: new URL('vendor/soundfont/sonivox.sf2', document.baseURI).href, scrollElement: $('sheet-scroll'), enableCursor: true, enableUserInteraction: true }
    });
  } catch (e) { notify('Não foi possível iniciar o leitor neste navegador. Tente uma versão atual do Safari, Chrome ou Firefox.'); console.error(e); return; }
  api.scoreLoaded.on(score => {
    selected = 0; $('tracks').replaceChildren();
    score.tracks.forEach((track,i) => {
      const button = document.createElement('button'); button.className = `track${i === 0 ? ' active' : ''}`; button.setAttribute('aria-pressed',String(i === 0));
      const number = document.createElement('span'); number.className = 'track-num'; number.textContent = String(i + 1).padStart(2,'0');
      const name = document.createElement('span'); name.textContent = track.name || `Faixa ${i + 1}`; button.title = name.textContent;
      button.append(number,name); button.addEventListener('click',() => chooseTrack(i)); $('tracks').append(button);
    });
    $('filename').textContent = fileName; $('filename').title = fileName; $('file-badge').textContent = isDemo ? 'EXEMPLO' : `${score.tracks.length} FAIXA${score.tracks.length === 1 ? '' : 'S'}`;
    $('sheet-scroll').scrollTop = 0; if (score.tracks.length) trackInfo(score.tracks[0]); applySolo();
    $('seek').value = 0; $('play').textContent = '▶'; $('play').setAttribute('aria-label','Reproduzir'); updateAudio();
  });
  api.renderFinished.on(() => setBusy(false));
  api.error.on(error => { console.error(error); setBusy(false); notify('Não foi possível concluir esta operação. Se o arquivo não abriu, ele pode estar danificado ou conter um recurso incompatível. Tente outro arquivo Guitar Pro.'); });
  api.playerReady.on(updateAudio);
  api.midiLoaded.on(e => { $('seek').max = Math.max(1,e.endTime); $('time').textContent = `0:00 / ${time(e.endTime)}`; updateAudio(); });
  api.playerStateChanged.on(e => { const playing = e.state === 1; $('play').textContent = playing ? 'Ⅱ' : '▶'; $('play').setAttribute('aria-label',playing ? 'Pausar' : 'Reproduzir'); $('audio-status').textContent = playing ? 'Reproduzindo · acompanhe o cursor na tablatura' : 'Áudio pronto · clique em reproduzir'; });
  api.playerPositionChanged.on(e => { $('seek').max = Math.max(1,e.endTime); $('seek').value = e.currentTime; $('time').textContent = `${time(e.currentTime)} / ${time(e.endTime)}`; });
  async function openBytes(bytes, name, demo) {
    try {
      const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
      if (!score.tracks.length) throw new Error('No tracks');
      api.stop(); fileName = name; isDemo = demo; notify('');
      api.renderScore(score, [0]);
    } catch (error) { console.error(error); setBusy(false); notify('Não foi possível ler este arquivo. Verifique se ele é um Guitar Pro válido (.gp, .gpx, .gp5, .gp4 ou .gp3). A tablatura anterior foi mantida.'); }
  }
  async function openFile(file) {
    if (!file || loading) return;
    if (!/\.(gp|gpx|gp5|gp4|gp3)$/i.test(file.name)) { notify('Escolha um arquivo .gp, .gpx, .gp5, .gp4 ou .gp3. PDF e imagens não são arquivos Guitar Pro.'); return; }
    if (file.size > 30 * 1024 * 1024) { notify('Este arquivo excede o limite de 30 MB. Exporte uma versão menor pelo Guitar Pro.'); return; }
    setBusy(true); notify('');
    try { const bytes = new Uint8Array(await file.arrayBuffer()); await new Promise(r => requestAnimationFrame(r)); await openBytes(bytes,file.name,false); }
    catch(e) { setBusy(false); notify('Não foi possível acessar o arquivo selecionado. Tente selecioná-lo novamente.'); }
  }
  async function demo() {
    if (loading) return; setBusy(true); notify('');
    try { const response = await fetch('primeiros-acordes.gp'); if (!response.ok) throw new Error('Demo unavailable'); await openBytes(new Uint8Array(await response.arrayBuffer()),'Estudo de demonstração',true); }
    catch(e) { setBusy(false); notify('Não foi possível abrir o exemplo. Você pode abrir seu próprio arquivo pelo botão acima.'); }
  }
  document.querySelectorAll('.open-file').forEach(b => b.addEventListener('click',() => $('file').click()));
  $('file').addEventListener('change',e => { openFile(e.target.files[0]); e.target.value = ''; });
  let dragDepth = 0;
  document.addEventListener('dragenter',e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); } });
  document.addEventListener('dragover',e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  document.addEventListener('dragleave',() => { dragDepth--; if (dragDepth <= 0) document.body.classList.remove('dragging'); });
  document.addEventListener('drop',e => { e.preventDefault(); dragDepth=0; document.body.classList.remove('dragging'); if (e.dataTransfer.files.length > 1) notify('Abra um arquivo de cada vez.'); else openFile(e.dataTransfer.files[0]); });
  $('view').addEventListener('change',applyView);
  const setZoom = amount => { zoom = Math.max(.5,Math.min(2,Math.round((zoom + amount)*10)/10)); $('zoom-label').textContent = `${Math.round(zoom*100)}%`; $('zoom-out').disabled = zoom <= .5; $('zoom-in').disabled = zoom >= 2; applyView(); };
  $('zoom-out').addEventListener('click',() => setZoom(-.1)); $('zoom-in').addEventListener('click',() => setZoom(.1));
  $('play').addEventListener('click',() => api.playPause()); $('stop').addEventListener('click',() => api.stop());
  $('seek').addEventListener('input',e => { api.timePosition = Number(e.target.value); });
  $('speed').addEventListener('change',e => { api.playbackSpeed = Number(e.target.value); });
  $('metronome').addEventListener('change',e => { api.metronomeVolume = e.target.checked ? .7 : 0; });
  $('solo').addEventListener('change',applySolo);
  $('print').addEventListener('click',() => api.print());
  $('demo').addEventListener('click',demo);
  $('download-demo').addEventListener('click',() => { const a=document.createElement('a'); a.href='primeiros-acordes.gp'; a.download='Primeiros_acordes.gp'; a.click(); });
  demo();
})();
