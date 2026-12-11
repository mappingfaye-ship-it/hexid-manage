/* HEXID MAPPING — application vanilla JS + Firebase */
(function () {
  'use strict';

  const firebase = window.firebase;
  if (!firebase) {
    alert('Firebase non chargé');
    return;
  }

  firebase.initializeApp(window.HEXID_FIREBASE_CONFIG);
  const auth = firebase.auth();
  const db = firebase.firestore();

  // Secondary app for creating users without signing out admin
  let secondaryApp;
  try {
    secondaryApp = firebase.app('Secondary');
  } catch (e) {
    secondaryApp = firebase.initializeApp(window.HEXID_FIREBASE_CONFIG, 'Secondary');
  }
  const secondaryAuth = secondaryApp.auth();

  let currentUser = null; // Firestore user profile
  let unsubs = [];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function toast(msg, type = 'ok') {
    const el = $('#toast');
    if (!el) return;
    el.className = 'alert alert-' + (type === 'error' ? 'error' : 'ok');
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 4000);
  }

  function clearSubs() {
    unsubs.forEach((u) => u && u());
    unsubs = [];
  }

  // ---------- AUTH ----------
  async function login(username, password) {
    const uname = username.trim().toLowerCase();
    const snap = await db.collection('usernames').doc(uname).get();
    if (!snap.exists) throw new Error('Identifiant inconnu');
    const { email } = snap.data();
    await auth.signInWithEmailAndPassword(email, password);
  }

  async function loadProfile(uid) {
    const snap = await db.collection('users').doc(uid).get();
    if (!snap.exists) throw new Error('Profil utilisateur introuvable dans Firestore');
    const data = snap.data();
    if (data.active === false) {
      await auth.signOut();
      throw new Error('Compte suspendu');
    }
    currentUser = { uid, id: uid, ...data };
    return currentUser;
  }

  function isAdmin() {
    return currentUser && currentUser.role === 'admin';
  }

  function can(perm) {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    const p = currentUser.permissions || {};
    return !!p[perm];
  }

  // ---------- ROUTING ----------
  function showPage(name) {
    $$('.page').forEach((p) => p.classList.add('hidden'));
    const page = $('#page-' + name);
    if (page) page.classList.remove('hidden');
    $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.page === name));
    $('#page-title').textContent = pageTitles[name] || name;
    clearSubs();
    const loader = pageLoaders[name];
    if (loader) loader();
  }

  const pageTitles = {
    dashboard: 'Tableau de bord',
    projects: 'Projets',
    equipment: 'Matériel',
    movements: 'Sorties / Retours',
    clients: 'Clients',
    admin: 'Administration',
    profile: 'Mon profil',
    legal: 'Mentions légales',
  };

  const pageLoaders = {
    dashboard: loadDashboard,
    projects: loadProjects,
    equipment: loadEquipment,
    movements: loadMovements,
    clients: loadClients,
    admin: loadAdmin,
    profile: loadProfilePage,
    legal: () => {},
  };

  // ---------- DASHBOARD ----------
  async function loadDashboard() {
    const [c, p, e] = await Promise.all([
      db.collection('clients').get(),
      db.collection('projects').get(),
      db.collection('equipment').get(),
    ]);
    $('#stat-clients').textContent = c.size;
    $('#stat-projects').textContent = p.size;
    $('#stat-equipment').textContent = e.size;
    $('#stat-user').textContent = currentUser.displayName || currentUser.username;
  }

  // ---------- CLIENTS ----------
  function loadClients() {
    const unsub = db.collection('clients').orderBy('name').onSnapshot((snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const tbody = $('#clients-tbody');
      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty">Aucun client</td></tr>`;
        return;
      }
      tbody.innerHTML = rows.map((c) => `
        <tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td>${esc(c.company || '—')}</td>
          <td>${esc(c.email || '')}<br><span style="color:var(--muted);font-size:12px">${esc(c.phone || '')}</span></td>
          <td>
            <button class="btn btn-ghost btn-sm" data-edit-client="${c.id}">Modifier</button>
            <button class="btn btn-ghost btn-sm" data-del-client="${c.id}" style="color:var(--danger)">Suppr.</button>
          </td>
        </tr>
      `).join('');
      // stash
      window.__clients = rows;
    }, (err) => toast(err.message, 'error'));
    unsubs.push(unsub);
  }

  function openClientModal(client) {
    $('#client-modal-title').textContent = client ? 'Modifier le client' : 'Nouveau client';
    $('#client-id').value = client?.id || '';
    $('#client-name').value = client?.name || '';
    $('#client-company').value = client?.company || '';
    $('#client-email').value = client?.email || '';
    $('#client-phone').value = client?.phone || '';
    $('#client-address').value = client?.address || '';
    $('#client-notes').value = client?.notes || '';
    $('#client-modal').classList.remove('hidden');
  }

  async function saveClient(e) {
    e.preventDefault();
    const id = $('#client-id').value;
    const data = {
      name: $('#client-name').value.trim(),
      company: $('#client-company').value.trim(),
      email: $('#client-email').value.trim(),
      phone: $('#client-phone').value.trim(),
      address: $('#client-address').value.trim(),
      notes: $('#client-notes').value.trim(),
      updatedAt: new Date().toISOString(),
    };
    if (!data.name) return toast('Nom requis', 'error');
    try {
      if (id) {
        await db.collection('clients').doc(id).update(data);
      } else {
        data.createdAt = new Date().toISOString();
        await db.collection('clients').add(data);
      }
      $('#client-modal').classList.add('hidden');
      toast('Client enregistré');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------- EQUIPMENT ----------
  function loadEquipment() {
    const unsub = db.collection('equipment').orderBy('name').onSnapshot((snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      window.__equipment = rows;
      const grid = $('#equipment-grid');
      if (!rows.length) {
        grid.innerHTML = `<div class="card card-pad empty">Aucun matériel. Cliquez sur Ajouter.</div>`;
        return;
      }
      grid.innerHTML = rows.map((item) => `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;gap:8px">
            <div>
              <div style="font-weight:600">${esc(item.name)}</div>
              <div style="font-size:12px;color:var(--muted)">${esc(item.reference || item.category || '')}</div>
              <div style="font-size:12px;margin-top:6px">Qté : ${item.quantity || 1}</div>
            </div>
            <div>
              <button class="btn btn-ghost btn-sm" data-edit-eq="${item.id}">✎</button>
              <button class="btn btn-ghost btn-sm" data-del-eq="${item.id}" style="color:var(--danger)">✕</button>
            </div>
          </div>
        </div>
      `).join('');
    });
    unsubs.push(unsub);
  }

  function openEqModal(item) {
    $('#eq-modal-title').textContent = item ? 'Modifier' : 'Nouveau matériel';
    $('#eq-id').value = item?.id || '';
    $('#eq-name').value = item?.name || '';
    $('#eq-ref').value = item?.reference || '';
    $('#eq-category').value = item?.category || 'autres';
    $('#eq-qty').value = item?.quantity || 1;
    $('#eq-notes').value = item?.notes || '';
    $('#eq-modal').classList.remove('hidden');
  }

  async function saveEq(e) {
    e.preventDefault();
    const id = $('#eq-id').value;
    const data = {
      name: $('#eq-name').value.trim(),
      reference: $('#eq-ref').value.trim(),
      category: $('#eq-category').value,
      quantity: Number($('#eq-qty').value) || 1,
      availableQuantity: Number($('#eq-qty').value) || 1,
      notes: $('#eq-notes').value.trim(),
      ownership: 'hexid',
      condition: 'good',
      updatedAt: new Date().toISOString(),
    };
    if (!data.name) return toast('Nom requis', 'error');
    try {
      if (id) {
        await db.collection('equipment').doc(id).update(data);
      } else {
        data.createdAt = new Date().toISOString();
        await db.collection('equipment').add(data);
      }
      $('#eq-modal').classList.add('hidden');
      toast('Matériel enregistré');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------- PROJECTS ----------
  function loadProjects() {
    const unsub = db.collection('projects').orderBy('updatedAt', 'desc').onSnapshot((snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      window.__projects = rows;
      const tbody = $('#projects-tbody');
      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty">Aucun projet</td></tr>`;
        return;
      }
      tbody.innerHTML = rows.map((p) => `
        <tr>
          <td><span style="font-family:monospace;font-size:12px">${esc(p.reference || '')}</span></td>
          <td><strong>${esc(p.name)}</strong></td>
          <td>${esc(p.clientName || '—')}</td>
          <td><span class="badge">${esc(p.status || '')}</span></td>
          <td>
            <button class="btn btn-ghost btn-sm" data-open-project="${p.id}">Ouvrir</button>
            <button class="btn btn-ghost btn-sm" data-del-project="${p.id}" style="color:var(--danger)">Suppr.</button>
          </td>
        </tr>
      `).join('');
    }, async () => {
      // fallback no index
      const snap = await db.collection('projects').get();
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      window.__projects = rows;
      const tbody = $('#projects-tbody');
      tbody.innerHTML = rows.map((p) => `
        <tr>
          <td>${esc(p.reference || '')}</td>
          <td><strong>${esc(p.name)}</strong></td>
          <td>${esc(p.clientName || '—')}</td>
          <td>${esc(p.status || '')}</td>
          <td><button class="btn btn-ghost btn-sm" data-open-project="${p.id}">Ouvrir</button></td>
        </tr>
      `).join('') || `<tr><td colspan="5" class="empty">Aucun projet</td></tr>`;
    });
    unsubs.push(unsub);
  }

  function openProjectModal(project) {
    $('#project-modal-title').textContent = project ? 'Modifier le projet' : 'Nouveau projet';
    $('#project-id').value = project?.id || '';
    $('#project-name').value = project?.name || '';
    $('#project-ref').value = project?.reference || '';
    $('#project-client').value = project?.clientName || '';
    $('#project-location').value = project?.locationName || project?.locationAddress || '';
    $('#project-date').value = project?.dateStart || '';
    $('#project-status').value = project?.status || 'brouillon';
    $('#project-desc').value = project?.description || '';
    // equipment multi
    renderProjectEqEditor(project?.equipmentItems || []);
    $('#project-modal').classList.remove('hidden');
  }

  function renderProjectEqEditor(items) {
    window.__projEq = items.slice();
    const box = $('#project-eq-list');
    box.innerHTML = items.map((it, i) => `
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
        <span style="flex:1">${esc(it.quantity)}× ${esc(it.name)}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-rm-proj-eq="${i}">✕</button>
      </div>
    `).join('') || '<div style="color:var(--muted);font-size:12px">Aucun matériel lié</div>';
  }

  async function saveProject(e) {
    e.preventDefault();
    const id = $('#project-id').value;
    const data = {
      name: $('#project-name').value.trim(),
      reference: $('#project-ref').value.trim(),
      clientName: $('#project-client').value.trim(),
      locationName: $('#project-location').value.trim(),
      dateStart: $('#project-date').value,
      status: $('#project-status').value,
      description: $('#project-desc').value.trim(),
      equipmentItems: window.__projEq || [],
      updatedAt: new Date().toISOString(),
    };
    if (!data.name) return toast('Nom requis', 'error');
    try {
      if (id) {
        await db.collection('projects').doc(id).update(data);
      } else {
        data.createdAt = new Date().toISOString();
        data.type = 'mapping';
        await db.collection('projects').add(data);
      }
      $('#project-modal').classList.add('hidden');
      toast('Projet enregistré');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------- MOVEMENTS + PDF ----------
  async function loadMovements() {
    const snap = await db.collection('projects').get();
    const projects = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    window.__projects = projects;
    const sel = $('#move-project');
    sel.innerHTML = '<option value="">— Sélectionner un projet —</option>' +
      projects.map((p) => `<option value="${p.id}">${esc(p.reference ? p.reference + ' — ' : '')}${esc(p.name)}</option>`).join('');
    $('#move-body').innerHTML = '<div class="empty">Sélectionnez un projet</div>';
  }

  function onMoveProjectChange() {
    const id = $('#move-project').value;
    const p = (window.__projects || []).find((x) => x.id === id);
    if (!p) {
      $('#move-body').innerHTML = '<div class="empty">Sélectionnez un projet</div>';
      return;
    }
    const items = p.equipmentItems || [];
    if (!items.length) {
      $('#move-body').innerHTML = '<div class="empty">Aucun matériel sur ce projet. Ouvrez le projet et ajoutez du matériel.</div>';
      window.__moveLines = [];
      return;
    }
    window.__moveLines = items.map((it) => ({
      ...it,
      unloaded: false,
      reloaded: false,
      missing: false,
      damaged: false,
    }));
    renderMoveTable();
  }

  function renderMoveTable() {
    const lines = window.__moveLines || [];
    $('#move-body').innerHTML = `
      <div class="table-wrap card">
        <table class="data">
          <thead>
            <tr>
              <th>Matériel</th><th>Qté</th>
              <th style="text-align:center">Déchargé</th>
              <th style="text-align:center">Rechargé</th>
              <th style="text-align:center">Manquant</th>
              <th style="text-align:center">Endommagé</th>
            </tr>
          </thead>
          <tbody>
            ${lines.map((l, i) => `
              <tr>
                <td>${esc(l.name)}</td>
                <td>${l.quantity}</td>
                ${['unloaded','reloaded','missing','damaged'].map((f) => `
                  <td style="text-align:center">
                    <button type="button" class="check-btn ${l[f]?'on':''}" data-toggle="${i}:${f}">${l[f]?'✓':''}</button>
                  </td>
                `).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="field" style="margin-top:16px">
        <label class="label">Observations</label>
        <textarea class="textarea" id="move-obs"></textarea>
      </div>
      <div class="row" style="margin-top:12px">
        <button type="button" class="btn btn-primary" id="btn-save-out">Valider sortie</button>
        <button type="button" class="btn btn-secondary" id="btn-save-in">Valider retour</button>
        <button type="button" class="btn btn-secondary" id="btn-pdf">Télécharger PDF A4</button>
      </div>
    `;
  }

  async function saveMovement(type) {
    const projectId = $('#move-project').value;
    const p = (window.__projects || []).find((x) => x.id === projectId);
    if (!p || !currentUser) return;
    try {
      await db.collection('equipment_movements').add({
        projectId: p.id,
        projectName: p.name,
        type,
        items: window.__moveLines || [],
        observations: $('#move-obs')?.value || '',
        responsibleId: currentUser.uid,
        responsibleName: currentUser.displayName || currentUser.username,
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });
      toast(type === 'checkout' ? 'Sortie enregistrée' : 'Retour enregistré');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function generatePdf() {
    const projectId = $('#move-project').value;
    const p = (window.__projects || []).find((x) => x.id === projectId);
    if (!p || !window.jspdf) {
      toast('Sélectionnez un projet', 'error');
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('HEXID MAPPING — Fiche matériel', 14, 18);
    doc.setFontSize(10);
    doc.text('Donnons vie à vos façades.', 14, 24);
    doc.text('Projet : ' + (p.name || ''), 14, 34);
    doc.text('Réf. : ' + (p.reference || '—'), 14, 40);
    doc.text('Lieu : ' + (p.locationName || p.locationAddress || '—'), 14, 46);
    doc.text('Date : ' + (p.dateStart || new Date().toLocaleDateString('fr-FR')), 14, 52);
    doc.text('Responsable : ' + (currentUser.displayName || currentUser.username), 14, 58);
    doc.text('Observations : ' + ($('#move-obs')?.value || '—'), 14, 64);

    const body = (window.__moveLines || []).map((l) => [
      l.name,
      String(l.quantity),
      l.unloaded ? 'Oui' : '',
      l.reloaded ? 'Oui' : '',
      l.missing ? 'Oui' : '',
      l.damaged ? 'Oui' : '',
    ]);
    if (doc.autoTable) {
      doc.autoTable({
        startY: 72,
        head: [['Matériel', 'Qté', 'Déchargé', 'Rechargé', 'Manquant', 'Endommagé']],
        body,
        headStyles: { fillColor: [26, 26, 26] },
        styles: { fontSize: 9 },
      });
    }
    const y = (doc.lastAutoTable && doc.lastAutoTable.finalY + 16) || 180;
    doc.text('Signature responsable : ________________', 14, y);
    doc.text('Signature réception : ________________', 110, y);
    doc.save('HEXID-' + (p.reference || p.id) + '-materiel.pdf');
  }

  // ---------- ADMIN ----------
  function loadAdmin() {
    if (!isAdmin()) {
      $('#admin-root').innerHTML = '<div class="alert alert-error">Réservé aux administrateurs</div>';
      return;
    }
    const unsub = db.collection('users').onSnapshot((snap) => {
      const users = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      $('#admin-users').innerHTML = users.map((u) => `
        <tr>
          <td>${esc(u.displayName || u.username)}</td>
          <td>${esc(u.username)}</td>
          <td>${esc(u.role)}</td>
          <td>${u.active !== false ? '<span class="badge badge-ok">Actif</span>' : '<span class="badge badge-danger">Suspendu</span>'}</td>
          <td>
            <button class="btn btn-ghost btn-sm" data-toggle-active="${u.id}" data-active="${u.active !== false}">${u.active !== false ? 'Suspendre' : 'Activer'}</button>
          </td>
        </tr>
      `).join('');
    });
    unsubs.push(unsub);
  }

  async function createUser(e) {
    e.preventDefault();
    if (!isAdmin()) return;
    const username = $('#new-username').value.trim().toLowerCase();
    const email = $('#new-email').value.trim();
    const password = $('#new-password').value;
    const displayName = $('#new-displayname').value.trim();
    const role = $('#new-role').value;
    if (!username || !email || password.length < 6) {
      return toast('Champs invalides (mdp ≥ 6)', 'error');
    }
    try {
      const cred = await secondaryAuth.createUserWithEmailAndPassword(email, password);
      const uid = cred.user.uid;
      await db.collection('users').doc(uid).set({
        uid,
        username,
        email,
        displayName: displayName || username,
        role,
        permissions: {},
        active: true,
        createdAt: new Date().toISOString(),
      });
      await db.collection('usernames').doc(username).set({ username, email, uid });
      await secondaryAuth.signOut();
      $('#new-user-form').reset();
      toast('Compte créé');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------- PROFILE ----------
  function loadProfilePage() {
    $('#prof-username').value = currentUser.username || '';
    $('#prof-display').value = currentUser.displayName || '';
    $('#prof-email').value = currentUser.email || '';
    $('#prof-phone').value = currentUser.phone || '';
    $('#prof-function').value = currentUser.function || '';
    const img = $('#prof-photo');
    if (currentUser.photoURL) {
      img.src = currentUser.photoURL;
      img.classList.remove('hidden');
      $('#prof-avatar-fallback').classList.add('hidden');
    } else {
      img.classList.add('hidden');
      $('#prof-avatar-fallback').classList.remove('hidden');
      $('#prof-avatar-fallback').textContent = (currentUser.displayName || currentUser.username || '?').slice(0, 2).toUpperCase();
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 400;
        let { width, height } = img;
        if (width > max || height > max) {
          const r = Math.min(max / width, max / height);
          width = Math.round(width * r);
          height = Math.round(height * r);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  async function saveProfile(e) {
    e.preventDefault();
    try {
      const photoURL = $('#prof-photo').dataset.url || currentUser.photoURL || null;
      await db.collection('users').doc(currentUser.uid).update({
        displayName: $('#prof-display').value.trim(),
        phone: $('#prof-phone').value.trim(),
        function: $('#prof-function').value.trim(),
        photoURL,
      });
      currentUser = { ...currentUser, displayName: $('#prof-display').value.trim(), photoURL };
      updateChrome();
      toast('Profil enregistré');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function updateChrome() {
    $('#chip-name').textContent = currentUser.displayName || currentUser.username;
    $('#chip-role').textContent = currentUser.role || '';
    const av = $('#chip-avatar');
    if (currentUser.photoURL) {
      av.innerHTML = `<img src="${currentUser.photoURL}" alt="">`;
    } else {
      av.innerHTML = (currentUser.displayName || currentUser.username || '?').slice(0, 2).toUpperCase();
    }
    // admin nav
    const adminNav = $('[data-page="admin"]');
    if (adminNav) adminNav.style.display = isAdmin() ? '' : 'none';
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- UI EVENTS ----------
  function bindEvents() {
    // nav
    $$('.nav-item[data-page]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        showPage(el.dataset.page);
        $('.sidebar')?.classList.remove('open');
      });
    });
    $('#menu-btn')?.addEventListener('click', () => $('.sidebar').classList.toggle('open'));
    $('#btn-logout')?.addEventListener('click', () => auth.signOut());

    // clients
    $('#btn-new-client')?.addEventListener('click', () => openClientModal(null));
    $('#client-form')?.addEventListener('submit', saveClient);
    $('#client-modal-close')?.addEventListener('click', () => $('#client-modal').classList.add('hidden'));
    document.addEventListener('click', async (e) => {
      const editC = e.target.closest('[data-edit-client]');
      if (editC) {
        const c = (window.__clients || []).find((x) => x.id === editC.dataset.editClient);
        if (c) openClientModal(c);
      }
      const delC = e.target.closest('[data-del-client]');
      if (delC && confirm('Supprimer ce client ?')) {
        await db.collection('clients').doc(delC.dataset.delClient).delete();
        toast('Client supprimé');
      }
      const editE = e.target.closest('[data-edit-eq]');
      if (editE) {
        const item = (window.__equipment || []).find((x) => x.id === editE.dataset.editEq);
        if (item) openEqModal(item);
      }
      const delE = e.target.closest('[data-del-eq]');
      if (delE && confirm('Supprimer ce matériel ?')) {
        await db.collection('equipment').doc(delE.dataset.delEq).delete();
        toast('Supprimé');
      }
      const openP = e.target.closest('[data-open-project]');
      if (openP) {
        const p = (window.__projects || []).find((x) => x.id === openP.dataset.openProject);
        if (p) openProjectModal(p);
      }
      const delP = e.target.closest('[data-del-project]');
      if (delP && confirm('Supprimer ce projet ?')) {
        await db.collection('projects').doc(delP.dataset.delProject).delete();
        toast('Projet supprimé');
      }
      const tog = e.target.closest('[data-toggle]');
      if (tog) {
        const [i, f] = tog.dataset.toggle.split(':');
        window.__moveLines[i][f] = !window.__moveLines[i][f];
        renderMoveTable();
      }
      const rmEq = e.target.closest('[data-rm-proj-eq]');
      if (rmEq) {
        window.__projEq.splice(+rmEq.dataset.rmProjEq, 1);
        renderProjectEqEditor(window.__projEq);
      }
      const togAct = e.target.closest('[data-toggle-active]');
      if (togAct && isAdmin()) {
        const active = togAct.dataset.active === 'true';
        await db.collection('users').doc(togAct.dataset.toggleActive).update({ active: !active });
      }
    });

    $('#btn-new-eq')?.addEventListener('click', () => openEqModal(null));
    $('#eq-form')?.addEventListener('submit', saveEq);
    $('#eq-modal-close')?.addEventListener('click', () => $('#eq-modal').classList.add('hidden'));

    $('#btn-new-project')?.addEventListener('click', () => openProjectModal(null));
    $('#project-form')?.addEventListener('submit', saveProject);
    $('#project-modal-close')?.addEventListener('click', () => $('#project-modal').classList.add('hidden'));
    $('#btn-add-proj-eq')?.addEventListener('click', () => {
      const eqId = $('#proj-eq-select').value;
      const qty = Number($('#proj-eq-qty').value) || 1;
      const eq = (window.__equipment || []).find((x) => x.id === eqId);
      if (!eq) return toast('Choisissez un matériel (chargez d’abord la page Matériel une fois)', 'error');
      window.__projEq = window.__projEq || [];
      window.__projEq.push({ equipmentId: eq.id, name: eq.name, quantity: qty, owner: 'HEXID' });
      renderProjectEqEditor(window.__projEq);
    });

    $('#move-project')?.addEventListener('change', onMoveProjectChange);
    document.addEventListener('click', (e) => {
      if (e.target.id === 'btn-save-out') saveMovement('checkout');
      if (e.target.id === 'btn-save-in') saveMovement('return');
      if (e.target.id === 'btn-pdf') generatePdf();
    });

    $('#new-user-form')?.addEventListener('submit', createUser);
    $('#profile-form')?.addEventListener('submit', saveProfile);
    $('#prof-photo-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = $('#prof-photo');
        img.src = dataUrl;
        img.dataset.url = dataUrl;
        img.classList.remove('hidden');
        $('#prof-avatar-fallback').classList.add('hidden');
      } catch (err) {
        toast('Image invalide', 'error');
      }
    });
  }

  // ---------- BOOT ----------
  async function showApp() {
    $('#login-screen').classList.add('hidden');
    $('#app-screen').classList.remove('hidden');
    updateChrome();
    // preload equipment for project form
    db.collection('equipment').get().then((snap) => {
      window.__equipment = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const sel = $('#proj-eq-select');
      if (sel) {
        sel.innerHTML = '<option value="">— Matériel —</option>' +
          window.__equipment.map((eq) => `<option value="${eq.id}">${esc(eq.name)}</option>`).join('');
      }
    });
    showPage('dashboard');
  }

  function showLogin() {
    clearSubs();
    currentUser = null;
    $('#app-screen').classList.add('hidden');
    $('#login-screen').classList.remove('hidden');
  }

  $('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-error');
    err.classList.add('hidden');
    try {
      await login($('#login-username').value, $('#login-password').value);
    } catch (ex) {
      err.textContent = ex.message;
      err.classList.remove('hidden');
    }
  });

  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      showLogin();
      return;
    }
    try {
      await loadProfile(user.uid);
      showApp();
    } catch (ex) {
      await auth.signOut();
      showLogin();
      const err = $('#login-error');
      if (err) {
        err.textContent = ex.message;
        err.classList.remove('hidden');
      }
    }
  });

  bindEvents();
})();
