import { useState, useEffect } from 'react';
import { Sprout, Users, Leaf, Plus, LogOut, Eye, EyeOff, Share2, User, Edit2, Shield, Settings, BarChart2, Megaphone, Trash2 } from 'lucide-react';
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// ─── Firebase storage helpers (same interface as window.storage) ──
const store = {
  get: async (key: string) => {
    try {
      const snap = await getDoc(doc(db, 'huerta', key));
      if (snap.exists()) return { value: snap.data().value };
      return null;
    } catch { return null; }
  },
  set: async (key: string, value: string) => {
    try {
      await setDoc(doc(db, 'huerta', key), { value });
      return true;
    } catch { return null; }
  }
};

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [plants, setPlants] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [committeeCode, setCommitteeCode] = useState('');
  const [newCommitteeCode, setNewCommitteeCode] = useState('');
  const [codeMsg, setCodeMsg] = useState<any>(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState(false);
  const [registerForm, setRegisterForm] = useState({ email: '', password: '', name: '', userType: '', sector: '', committeeCode: '' });
  const [plantForm, setPlantForm] = useState({ plantType: '', customType: '', status: '', notes: '' });
  const [sharingPlantId, setSharingPlantId] = useState<string | null>(null);
  const [editingPlantId, setEditingPlantId] = useState<string | null>(null);
  const [deletingPlantId, setDeletingPlantId] = useState<string | null>(null);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverMsg, setRecoverMsg] = useState<any>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', body: '', priority: 'normal' });
  const [deletingAnnouncementId, setDeletingAnnouncementId] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState('users');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const u = await store.get('huerta_users');
      const p = await store.get('huerta_plants');
      const c = await store.get('huerta_committee_code');
      const a = await store.get('huerta_announcements');
      if (u) {
        const all = JSON.parse(u.value);
        const valid = all.filter((x: any) => x.email);
        setUsers(valid);
      }
      if (p) setPlants(JSON.parse(p.value));
      if (c) setCommitteeCode(c.value);
      if (a) setAnnouncements(JSON.parse(a.value));
    } catch (e) { console.log('Iniciando vacío'); }
    setLoading(false);
  };

  const saveData = async (type: string, data: any) => {
    try { await store.set(`huerta_${type}`, JSON.stringify(data)); }
    catch (e) { console.error('Error guardando:', e); }
  };

  const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleLogin = () => {
    if (loginForm.email === 'admin' && loginForm.password === 'admin') {
      setCurrentUser({ id: 'admin', name: 'Administrador', type: 'admin' });
      setCurrentView('admin');
      setLoginForm({ email: '', password: '' });
      return;
    }
    if (!loginForm.email || !loginForm.password) { setLoginError(true); return; }
    const user = users.find(u => u.email === loginForm.email && u.password === loginForm.password);
    if (user) {
      setCurrentUser(user);
      setCurrentView(user.type === 'cultivator' ? 'cultivator' : 'community');
      setLoginForm({ email: '', password: '' });
      setLoginError(false);
    } else { setLoginError(true); }
  };

  const handleRegister = async () => {
    if (!registerForm.userType) { alert('Por favor selecciona el tipo de usuario'); return; }
    if (registerForm.userType === 'cultivator') {
      if (!registerForm.sector) { alert('Por favor ingresa tu número de bancal'); return; }
      if (!registerForm.committeeCode) { alert('Por favor ingresa el Código Comité'); return; }
      if (registerForm.committeeCode !== committeeCode) { alert('Código Comité incorrecto. Contáctate con el comité de la huerta.'); return; }
    }
    if (!registerForm.name) { alert('Por favor ingresa tu nombre'); return; }
    if (!registerForm.email || !isValidEmail(registerForm.email)) { alert('Por favor ingresa un correo electrónico válido'); return; }
    if (!registerForm.password) { alert('Por favor ingresa una contraseña'); return; }
    if (users.find(u => u.email === registerForm.email)) { alert('Este correo ya está registrado'); return; }
    const newUser = {
      id: Date.now().toString(), email: registerForm.email, password: registerForm.password,
      name: registerForm.name, type: registerForm.userType, sector: registerForm.sector || null
    };
    const updated = [...users, newUser];
    setUsers(updated);
    await saveData('users', updated);
    setCurrentUser(newUser);
    setCurrentView(newUser.type === 'cultivator' ? 'cultivator' : 'community');
    setRegisterForm({ email: '', password: '', name: '', userType: '', sector: '', committeeCode: '' });
  };

  const handleRecover = () => {
    if (!recoverEmail) { setRecoverMsg({ type: 'error', text: 'Ingresa tu correo electrónico' }); return; }
    if (!isValidEmail(recoverEmail)) { setRecoverMsg({ type: 'error', text: 'Ingresa un correo válido' }); return; }
    const user = users.find(u => u.email && u.email.toLowerCase() === recoverEmail.toLowerCase());
    if (!user) { setRecoverMsg({ type: 'error', text: 'No existe una cuenta con ese correo' }); return; }
    setRecoverMsg({ type: 'ok', text: `Tu contraseña es: ${user.password}` });
  };

  const handleAddPlant = async () => {
    if (!plantForm.plantType || !plantForm.status) { alert('Por favor completa todos los campos requeridos'); return; }
    const newPlant = {
      id: Date.now().toString(), userId: currentUser.id, userName: currentUser.name,
      sector: currentUser.sector, type: plantForm.plantType, customType: plantForm.customType,
      status: plantForm.status, notes: plantForm.notes, sharedQuantity: null, sharedContact: null
    };
    const updated = [...plants, newPlant];
    setPlants(updated);
    await saveData('plants', updated);
    setPlantForm({ plantType: '', customType: '', status: '', notes: '' });
  };

  const handleSharePlant = async (plantId: string, quantity: string, contact: string) => {
    const updated = plants.map(p => p.id === plantId ? { ...p, sharedQuantity: quantity, sharedContact: contact } : p);
    setPlants(updated);
    await saveData('plants', updated);
  };

  const handleUnshareFood = async (plantId: string) => {
    const updated = plants.map(p => p.id === plantId ? { ...p, sharedQuantity: null, sharedContact: null } : p);
    setPlants(updated);
    await saveData('plants', updated);
  };

  const handleDeletePlant = async (plantId: string) => {
    const updated = plants.filter(p => p.id !== plantId);
    setPlants(updated);
    await store.set('huerta_plants', JSON.stringify(updated));
    setDeletingPlantId(null);
  };

  const handleUpdatePlantStatus = async (plantId: string, newStatus: string) => {
    const updated = plants.map(p => p.id === plantId ? { ...p, status: newStatus } : p);
    setPlants(updated);
    await saveData('plants', updated);
    setEditingPlantId(null);
  };

  const handleDeleteUser = async (userId: string) => {
    const updatedUsers = users.filter(u => u.id !== userId);
    const updatedPlants = plants.filter(p => p.userId !== userId);
    setUsers(updatedUsers);
    setPlants(updatedPlants);
    await store.set('huerta_users', JSON.stringify(updatedUsers));
    await store.set('huerta_plants', JSON.stringify(updatedPlants));
    setDeletingUserId(null);
  };

  const handleSaveCommitteeCode = async () => {
    if (!newCommitteeCode) { setCodeMsg({ type: 'error', text: 'Ingresa un código válido' }); return; }
    setCommitteeCode(newCommitteeCode);
    await store.set('huerta_committee_code', newCommitteeCode);
    setCodeMsg({ type: 'ok', text: `Código guardado: ${newCommitteeCode}` });
    setNewCommitteeCode('');
  };

  const handleAddAnnouncement = async () => {
    if (!announcementForm.title || !announcementForm.body) { alert('Por favor completa título y mensaje'); return; }
    const ann = {
      id: Date.now().toString(), title: announcementForm.title,
      body: announcementForm.body, priority: announcementForm.priority,
      timestamp: Date.now()
    };
    const updated = [ann, ...announcements];
    setAnnouncements(updated);
    await saveData('announcements', updated);
    setAnnouncementForm({ title: '', body: '', priority: 'normal' });
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const updated = announcements.filter(a => a.id !== id);
    setAnnouncements(updated);
    await saveData('announcements', updated);
    setDeletingAnnouncementId(null);
  };

  const handleLogout = () => { setCurrentUser(null); setCurrentView('home'); };

  const getPlantIcon = (type: string) => {
    const icons: Record<string, string> = {
      'Tomate':'🍅','Pimentón':'🫑','Ají':'🌶️','Zapallo Italiano':'🥒','Zapallo Camote':'🎃',
      'Maíz (Choclo)':'🌽','Porotos Verdes':'🫛','Porotos Granados':'🫘','Berenjena':'🍆',
      'Albahaca':'🌿','Melón':'🍈','Sandía':'🍉','Pepino':'🥒','Habas':'🫘','Arvejas':'🫛',
      'Ajos':'🧄','Cebolla':'🧅','Puerro':'🧅','Zanahoria':'🥕','Espinaca':'🥬','Cilantro':'🌿',
      'Perejil':'🌿','Brócoli':'🥦','Coliflor':'🥦','Repollo':'🥬','Kale':'🥬','Rúcula':'🥬',
      'Mizuna':'🥬','Acelga':'🥬','Lechuga':'🥗','Rabanitos':'🌸','Betarraga':'🫐','Apio':'🌿','Otro':'🌱'
    };
    return icons[type] || '🌱';
  };

  const plantOptions = [
    'Acelga','Ajos','Ají','Albahaca','Apio','Arvejas','Berenjena','Betarraga',
    'Brócoli','Cebolla','Cilantro','Coliflor','Espinaca','Habas','Kale','Lechuga',
    'Maíz (Choclo)','Melón','Mizuna','Pepino','Perejil','Pimentón','Porotos Granados',
    'Porotos Verdes','Puerro','Rabanitos','Repollo','Rúcula','Sandía','Tomate',
    'Zanahoria','Zapallo Camote','Zapallo Italiano','Otro'
  ];

  const timeAgo = (ts: number) => {
    const diff = Date.now() - ts;
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'hace un momento';
    if (m < 60) return `hace ${m} min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `hace ${h}h`;
    return `hace ${Math.floor(h / 24)}d`;
  };

  const WhatsAppBtn = ({ number, label = 'Contactar por WhatsApp' }: { number: string, label?: string }) => (
    <a href={`https://wa.me/${number.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
      className="flex items-center justify-center gap-2 bg-green-500 text-white text-sm py-2 px-3 rounded-lg hover:bg-green-600 transition-colors">
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.852L.057 23.55a.75.75 0 00.916.908l5.85-1.53A11.953 11.953 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.718 9.718 0 01-4.964-1.363l-.355-.211-3.674.963.98-3.588-.232-.369A9.718 9.718 0 012.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/></svg>
      {label}
    </a>
  );

  const AnnouncementsPanel = () => (
    announcements.length > 0 ? (
      <div className="space-y-3">
        {announcements.map(ann => (
          <div key={ann.id} className={`rounded-xl p-4 border-l-4 ${ann.priority === 'urgent' ? 'bg-red-50 border-red-500' : ann.priority === 'important' ? 'bg-yellow-50 border-yellow-500' : 'bg-blue-50 border-blue-400'}`}>
            <div className="flex items-start gap-2">
              <Megaphone className={`w-5 h-5 mt-0.5 flex-shrink-0 ${ann.priority === 'urgent' ? 'text-red-600' : ann.priority === 'important' ? 'text-yellow-600' : 'text-blue-500'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className={`font-bold text-sm ${ann.priority === 'urgent' ? 'text-red-800' : ann.priority === 'important' ? 'text-yellow-800' : 'text-blue-800'}`}>{ann.title}</p>
                  {ann.priority === 'urgent' && <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded-full font-semibold">🚨 URGENTE</span>}
                  {ann.priority === 'important' && <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full font-semibold">⚠️ IMPORTANTE</span>}
                </div>
                <p className="text-sm text-gray-700 mt-1">{ann.body}</p>
                <p className="text-xs text-gray-400 mt-1">{timeAgo(ann.timestamp)} · Comité Huerta</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    ) : null
  );

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
      <div className="text-center">
        <Sprout className="w-12 h-12 text-green-600 mx-auto mb-3 animate-bounce" />
        <p className="text-green-700 font-semibold">Cargando Espacio Huerta...</p>
      </div>
    </div>
  );

  // ─── HOME ───────────────────────────────────────────────
  if (currentView === 'home') {
    const samplePlants = plants.slice(0, 6);
    const sharedPlants = plants.filter(p => p.sharedQuantity);
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-2"><Sprout className="w-10 h-10 text-green-600" /></div>
            <h1 className="text-4xl font-bold text-green-800 mb-1">Espacio Huerta</h1>
            <p className="text-lg text-green-700">de Parque Cousiño</p>
            <p className="text-gray-500 mt-1 text-sm">Cultivando comunidad, compartiendo cosechas</p>
          </div>

          <div className="flex justify-center gap-3 mb-8 flex-wrap">
            {loginError && <div className="w-full text-center"><span className="text-red-600 text-sm font-semibold">⚠️ Correo o contraseña incorrectos</span></div>}
            <div onClick={() => setCurrentView('login')} className="bg-green-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-green-700 transition-colors cursor-pointer shadow">Iniciar sesión</div>
            <div onClick={() => setCurrentView('register')} className="bg-white text-green-700 border-2 border-green-600 px-6 py-2.5 rounded-full font-semibold hover:bg-green-50 transition-colors cursor-pointer shadow">Registrarse</div>
          </div>

          {announcements.length > 0 && (
            <div className="max-w-2xl mx-auto mb-8 bg-white rounded-xl shadow p-5">
              <h3 className="text-base font-bold text-gray-700 flex items-center gap-2 mb-3"><Megaphone size={18} className="text-blue-500" />Avisos del Comité</h3>
              <AnnouncementsPanel />
            </div>
          )}

          {sharedPlants.length > 0 && (
            <div className="max-w-4xl mx-auto mb-10">
              <h2 className="text-2xl font-bold text-green-800 mb-1 text-center flex items-center justify-center gap-2"><Share2 className="w-6 h-6" />Lo que se está Compartiendo</h2>
              <p className="text-center text-gray-500 mb-6 text-sm">Alimentos disponibles para la comunidad</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {sharedPlants.slice(0, 6).map(plant => (
                  <div key={plant.id} className="bg-white rounded-xl shadow p-4 text-center">
                    <div className="text-4xl mb-2">{getPlantIcon(plant.type)}</div>
                    <h3 className="font-bold text-green-800">{plant.type === 'Otro' ? plant.customType : plant.type}</h3>
                    <span className="inline-block mt-2 text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">Disponible</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {samplePlants.length > 0 && (
            <div className="max-w-4xl mx-auto mb-10">
              <h2 className="text-2xl font-bold text-green-800 mb-1 text-center flex items-center justify-center gap-2"><Sprout className="w-6 h-6" />Lo que se está cultivando</h2>
              <p className="text-center text-gray-500 mb-6 text-sm">Una muestra de lo que crece en nuestra huerta</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {samplePlants.map(plant => (
                  <div key={plant.id} className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                    <div className="text-4xl mb-2">{getPlantIcon(plant.type)}</div>
                    <h3 className="font-bold text-green-800">{plant.type === 'Otro' ? plant.customType : plant.type}</h3>
                    <p className="text-xs text-gray-500 mt-1">Bancal {plant.sector}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── LOGIN ──────────────────────────────────────────────
  if (currentView === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-6"><Sprout className="w-12 h-12 text-green-600 mx-auto mb-2" /><h2 className="text-3xl font-bold text-green-800">Iniciar Sesión</h2></div>
            {loginError && <div className="bg-red-100 border-2 border-red-500 text-red-700 px-4 py-3 rounded-lg mb-4"><p className="text-sm font-bold text-center">⚠️ Por favor revisa tus datos</p></div>}
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label><input type="email" value={loginForm.email} onChange={e => { setLoginForm({...loginForm, email: e.target.value}); setLoginError(false); }} placeholder="tu@correo.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
                <div className="relative"><input type={showPassword ? 'text' : 'password'} value={loginForm.password} onChange={e => { setLoginForm({...loginForm, password: e.target.value}); setLoginError(false); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /><div onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-500 cursor-pointer">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</div></div>
              </div>
              <div onClick={handleLogin} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors text-center cursor-pointer">Ingresar</div>
              <p className="text-center text-sm text-gray-500"><span onClick={() => setCurrentView('recover')} className="text-blue-600 hover:text-blue-800 underline cursor-pointer">¿Olvidaste tu contraseña?</span></p>
              <div onClick={() => { setCurrentView('home'); setLoginError(false); }} className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center cursor-pointer">Volver</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── RECOVER ────────────────────────────────────────────
  if (currentView === 'recover') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-6"><Sprout className="w-12 h-12 text-green-600 mx-auto mb-2" /><h2 className="text-3xl font-bold text-green-800">Recuperar Contraseña</h2><p className="text-gray-500 text-sm mt-1">Ingresa tu correo para ver tu contraseña</p></div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label><input type="email" value={recoverEmail} onChange={e => { setRecoverEmail(e.target.value); setRecoverMsg(null); }} placeholder="tu@correo.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>
              {recoverMsg && <div className={`px-4 py-3 rounded-lg text-sm font-medium text-center ${recoverMsg.type === 'ok' ? 'bg-green-100 border border-green-400 text-green-800' : 'bg-red-100 border border-red-400 text-red-700'}`}>{recoverMsg.type === 'ok' ? '🔑 ' : '⚠️ '}{recoverMsg.text}</div>}
              <div onClick={handleRecover} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center cursor-pointer">Recuperar Contraseña</div>
              <div onClick={() => { setCurrentView('home'); setRecoverMsg(null); setRecoverEmail(''); }} className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center cursor-pointer">Volver</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── REGISTER ───────────────────────────────────────────
  if (currentView === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-6"><Sprout className="w-12 h-12 text-green-600 mx-auto mb-2" /><h2 className="text-3xl font-bold text-green-800">Registro</h2></div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Usuario *</label>
                <select value={registerForm.userType} onChange={e => setRegisterForm({...registerForm, userType: e.target.value, sector: '', committeeCode: ''})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500">
                  <option value="">Selecciona...</option><option value="cultivator">🌱 Huertero Orgulloso</option><option value="observer">🏘️ Vecino Parque Cousiño</option>
                </select>
              </div>
              {registerForm.userType === 'cultivator' && (<>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Número de Bancal *</label><input type="text" value={registerForm.sector} onChange={e => setRegisterForm({...registerForm, sector: e.target.value})} placeholder="Ej: 1, 2, 15..." className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Código Comité *</label><input type="password" value={registerForm.committeeCode} onChange={e => setRegisterForm({...registerForm, committeeCode: e.target.value})} placeholder="Ingresa el código del comité" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /><p className="text-xs text-gray-400 mt-1">Solicita este código al comité de la huerta</p></div>
              </>)}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo *</label><input type="text" value={registerForm.name} onChange={e => setRegisterForm({...registerForm, name: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico *</label><input type="email" value={registerForm.email} onChange={e => setRegisterForm({...registerForm, email: e.target.value})} placeholder="tu@correo.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Contraseña *</label>
                <div className="relative"><input type={showPassword ? 'text' : 'password'} value={registerForm.password} onChange={e => setRegisterForm({...registerForm, password: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /><div onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-500 cursor-pointer">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</div></div>
              </div>
              <div onClick={handleRegister} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors text-center cursor-pointer">Registrarse</div>
              <div onClick={() => setCurrentView('home')} className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center cursor-pointer">Volver</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── ADMIN ──────────────────────────────────────────────
  if (currentView === 'admin') {
    const huerteros = users.filter(u => u.type === 'cultivator');
    const vecinos = users.filter(u => u.type === 'observer');
    const plantCounts: Record<string, number> = {};
    const statusCounts: Record<string, number> = { 'Sembrado': 0, 'Creciendo': 0, 'Listo para cosechar': 0 };
    plants.forEach(p => {
      const label = p.type === 'Otro' ? (p.customType || 'Otro') : p.type;
      plantCounts[label] = (plantCounts[label] || 0) + 1;
      if (statusCounts[p.status] !== undefined) statusCounts[p.status]++;
    });
    const topPlants = Object.entries(plantCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const maxCount = topPlants.length > 0 ? topPlants[0][1] : 1;
    const tabs = [
      { id: 'users', label: 'Usuarios', icon: <Users size={16} /> },
      { id: 'announcements', label: 'Anuncios', icon: <Megaphone size={16} /> },
      { id: 'stats', label: 'Estadísticas', icon: <BarChart2 size={16} /> },
      { id: 'settings', label: 'Configuración', icon: <Settings size={16} /> },
    ];
    return (
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-gray-800 text-white p-4 shadow-lg">
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2"><Shield className="w-8 h-8 text-yellow-400" /><div><h1 className="text-xl font-bold">Panel de Administración</h1><p className="text-sm text-gray-300">Espacio Huerta · Parque Cousiño</p></div></div>
            <div onClick={handleLogout} className="flex items-center gap-2 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 cursor-pointer"><LogOut size={18} />Salir</div>
          </div>
        </nav>
        <div className="bg-white shadow-sm sticky top-0 z-10">
          <div className="container mx-auto px-4">
            <div className="flex overflow-x-auto">
              {tabs.map(t => (
                <div key={t.id} onClick={() => setAdminTab(t.id)} className={`flex items-center gap-1.5 px-5 py-4 text-sm font-semibold cursor-pointer border-b-2 transition-colors whitespace-nowrap ${adminTab === t.id ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t.icon}{t.label}</div>
              ))}
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 py-8 space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Huerteros', value: huerteros.length, color: 'text-green-700' },
              { label: 'Vecinos', value: vecinos.length, color: 'text-blue-600' },
              { label: 'Plantas', value: plants.length, color: 'text-emerald-600' },
              { label: 'Listas cosecha', value: statusCounts['Listo para cosechar'], color: 'text-amber-600' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl shadow p-4 text-center">
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-gray-500 text-sm mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          {adminTab === 'announcements' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Megaphone className="w-5 h-5 text-blue-600" />Nuevo Anuncio</h2>
                <div className="space-y-3">
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Título *</label><input type="text" value={announcementForm.title} onChange={e => setAnnouncementForm({...announcementForm, title: e.target.value})} placeholder="Ej: Reunión este sábado" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 text-sm" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Mensaje *</label><textarea value={announcementForm.body} onChange={e => setAnnouncementForm({...announcementForm, body: e.target.value})} rows={3} placeholder="Escribe el contenido del anuncio..." className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 text-sm" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Prioridad</label>
                    <select value={announcementForm.priority} onChange={e => setAnnouncementForm({...announcementForm, priority: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 text-sm">
                      <option value="normal">📋 Normal</option><option value="important">⚠️ Importante</option><option value="urgent">🚨 Urgente</option>
                    </select>
                  </div>
                  <div onClick={handleAddAnnouncement} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center cursor-pointer">Publicar Anuncio</div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Anuncios Publicados ({announcements.length})</h2>
                {announcements.length === 0 ? <p className="text-gray-400 text-center py-6">No hay anuncios publicados</p> : (
                  <div className="space-y-3">
                    {announcements.map(ann => (
                      <div key={ann.id} className={`rounded-xl p-4 border-l-4 ${ann.priority === 'urgent' ? 'bg-red-50 border-red-500' : ann.priority === 'important' ? 'bg-yellow-50 border-yellow-500' : 'bg-blue-50 border-blue-400'}`}>
                        {deletingAnnouncementId === ann.id ? (
                          <div className="flex gap-2 items-center">
                            <p className="text-sm text-red-700 font-semibold flex-1">¿Eliminar este anuncio?</p>
                            <div onClick={() => handleDeleteAnnouncement(ann.id)} className="bg-red-500 text-white text-xs px-3 py-1.5 rounded-lg cursor-pointer">Sí</div>
                            <div onClick={() => setDeletingAnnouncementId(null)} className="bg-gray-300 text-gray-700 text-xs px-3 py-1.5 rounded-lg cursor-pointer">No</div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1 min-w-0"><p className="font-bold text-sm text-gray-800">{ann.title}</p><p className="text-sm text-gray-600 mt-0.5">{ann.body}</p><p className="text-xs text-gray-400 mt-1">{timeAgo(ann.timestamp)}</p></div>
                            <div onClick={() => setDeletingAnnouncementId(ann.id)} className="text-red-400 hover:text-red-600 cursor-pointer flex-shrink-0"><Trash2 size={16} /></div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {adminTab === 'stats' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><BarChart2 className="w-5 h-5 text-emerald-600" />Estado de las Plantas</h2>
              <div className="grid grid-cols-3 gap-4 mb-6">
                {[
                  { label: 'Sembrado', count: statusCounts['Sembrado'], color: 'bg-green-100 text-green-700 border-green-300', icon: '🌱' },
                  { label: 'Creciendo', count: statusCounts['Creciendo'], color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: '🌿' },
                  { label: 'Lista para cosechar', count: statusCounts['Listo para cosechar'], color: 'bg-amber-100 text-amber-700 border-amber-300', icon: '✅' },
                ].map(s => (
                  <div key={s.label} className={`border-2 rounded-xl p-4 text-center ${s.color}`}>
                    <p className="text-2xl mb-1">{s.icon}</p><p className="text-3xl font-bold">{s.count}</p><p className="text-xs font-medium mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
              <h3 className="font-bold text-gray-700 mb-3">Top variedades cultivadas</h3>
              {topPlants.length === 0 ? <p className="text-gray-400 text-center py-4">No hay plantas registradas</p> : (
                <div className="space-y-2">
                  {topPlants.map(([name, count]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className="text-xl w-8 text-center">{getPlantIcon(name)}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-0.5"><span className="text-sm font-medium text-gray-700">{name}</span><span className="text-sm font-bold text-emerald-700">{count}</span></div>
                        <div className="w-full bg-gray-100 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full transition-all" style={{ width: `${(count / maxCount) * 100}%` }} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {adminTab === 'users' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-green-800 mb-4 flex items-center gap-2"><Sprout className="w-5 h-5" />Huerteros Orgullosos ({huerteros.length})</h2>
                {huerteros.length === 0 ? <p className="text-gray-400 text-center py-4">No hay huerteros registrados</p> : (
                  <div className="space-y-4">
                    {huerteros.map(user => {
                      const userPlants = plants.filter(p => p.userId === user.id);
                      return (
                        <div key={user.id} className="border-2 border-green-100 rounded-xl p-4">
                          {deletingUserId === user.id ? (
                            <div className="bg-red-50 border border-red-300 rounded-lg p-3 space-y-2">
                              <p className="text-sm text-red-800 font-semibold text-center">¿Eliminar a {user.name} y todas sus plantas?</p>
                              <div className="flex gap-2">
                                <div onClick={() => handleDeleteUser(user.id)} className="flex-1 bg-red-500 text-white text-sm py-2 rounded-lg text-center cursor-pointer font-semibold">Sí, Eliminar</div>
                                <div onClick={() => setDeletingUserId(null)} className="flex-1 bg-gray-300 text-gray-700 text-sm py-2 rounded-lg text-center cursor-pointer">Cancelar</div>
                              </div>
                            </div>
                          ) : (<>
                            <div className="flex justify-between items-start">
                              <div><p className="font-bold text-green-800 text-lg">{user.name}</p><p className="text-sm text-gray-500">{user.email}</p><p className="text-sm text-gray-600 mt-1">🌱 Bancal <span className="font-semibold">{user.sector}</span></p></div>
                              <div onClick={() => setDeletingUserId(user.id)} className="bg-red-500 text-white text-xs px-3 py-1.5 rounded-lg cursor-pointer hover:bg-red-600">Eliminar</div>
                            </div>
                            {userPlants.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-green-100">
                                <p className="text-sm font-medium text-gray-600 mb-2">Plantas ({userPlants.length}):</p>
                                <div className="flex flex-wrap gap-2">
                                  {userPlants.map(plant => (
                                    <span key={plant.id} className="inline-flex items-center gap-1 bg-green-50 border border-green-200 text-green-800 text-xs px-2 py-1 rounded-full">
                                      {getPlantIcon(plant.type)} {plant.type === 'Otro' ? plant.customType : plant.type}
                                      <span className="text-gray-400">· {plant.status}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-blue-800 mb-4 flex items-center gap-2"><Users className="w-5 h-5" />Vecinos Parque Cousiño ({vecinos.length})</h2>
                {vecinos.length === 0 ? <p className="text-gray-400 text-center py-4">No hay vecinos registrados</p> : (
                  <div className="space-y-3">
                    {vecinos.map(user => (
                      <div key={user.id} className="border-2 border-blue-100 rounded-xl p-4">
                        {deletingUserId === user.id ? (
                          <div className="bg-red-50 border border-red-300 rounded-lg p-3 space-y-2">
                            <p className="text-sm text-red-800 font-semibold text-center">¿Eliminar a {user.name}?</p>
                            <div className="flex gap-2">
                              <div onClick={() => handleDeleteUser(user.id)} className="flex-1 bg-red-500 text-white text-sm py-2 rounded-lg text-center cursor-pointer font-semibold">Sí, Eliminar</div>
                              <div onClick={() => setDeletingUserId(null)} className="flex-1 bg-gray-300 text-gray-700 text-sm py-2 rounded-lg text-center cursor-pointer">Cancelar</div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-center">
                            <div><p className="font-bold text-blue-800">{user.name}</p><p className="text-sm text-gray-500">{user.email}</p><span className="inline-block mt-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">🏘️ Vecino</span></div>
                            <div onClick={() => setDeletingUserId(user.id)} className="bg-red-500 text-white text-xs px-3 py-1.5 rounded-lg cursor-pointer hover:bg-red-600">Eliminar</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {adminTab === 'settings' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-1 flex items-center gap-2"><Settings className="w-5 h-5 text-yellow-600" />Código Comité</h2>
              <p className="text-sm text-gray-500 mb-4">Necesario para que los Huerteros Orgullosos puedan registrarse.</p>
              <div className="bg-gray-100 px-4 py-2 rounded-lg text-gray-700 text-sm font-mono mb-3">Código actual: <span className="font-bold text-green-700">{committeeCode || 'No definido'}</span></div>
              <div className="flex gap-3">
                <input type="text" value={newCommitteeCode} onChange={e => { setNewCommitteeCode(e.target.value); setCodeMsg(null); }} placeholder="Ingresa nuevo código..." className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 text-sm" />
                <div onClick={handleSaveCommitteeCode} className="bg-yellow-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-yellow-600 cursor-pointer text-sm">Guardar</div>
              </div>
              {codeMsg && <p className={`text-sm mt-2 font-medium ${codeMsg.type === 'ok' ? 'text-green-700' : 'text-red-600'}`}>{codeMsg.type === 'ok' ? '✅ ' : '⚠️ '}{codeMsg.text}</p>}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── CULTIVATOR ─────────────────────────────────────────
  if (currentView === 'cultivator') {
    const myPlants = plants.filter(p => p.userId === currentUser.id);
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
        <nav className="bg-green-700 text-white p-4 shadow-lg">
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2"><Sprout className="w-8 h-8" /><div><h1 className="text-xl font-bold">Espacio Huerta</h1><p className="text-sm text-green-100">Bienvenido/a, {currentUser.name}</p></div></div>
            <div onClick={handleLogout} className="flex items-center gap-2 bg-green-600 px-4 py-2 rounded-lg hover:bg-green-800 cursor-pointer"><LogOut size={20} />Salir</div>
          </div>
        </nav>
        <div className="container mx-auto px-4 py-8">
          {announcements.length > 0 && (
            <div className="mb-6 bg-white rounded-xl shadow p-5">
              <h3 className="text-base font-bold text-gray-700 flex items-center gap-2 mb-3"><Megaphone size={18} className="text-blue-500" />Avisos del Comité</h3>
              <AnnouncementsPanel />
            </div>
          )}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-green-800 mb-4 flex items-center gap-2"><Plus className="w-6 h-6" />Registrar Nueva Planta</h2>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Planta</label>
                <select value={plantForm.plantType} onChange={e => setPlantForm({...plantForm, plantType: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500">
                  <option value="">Selecciona...</option>
                  {plantOptions.map(p => <option key={p} value={p}>{getPlantIcon(p)} {p}</option>)}
                </select>
              </div>
              {plantForm.plantType === 'Otro' && <div><label className="block text-sm font-medium text-gray-700 mb-1">Especifica el tipo</label><input type="text" value={plantForm.customType} onChange={e => setPlantForm({...plantForm, customType: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" /></div>}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                <select value={plantForm.status} onChange={e => setPlantForm({...plantForm, status: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500">
                  <option value="">Selecciona...</option>
                  <option value="Sembrado">🌱 Sembrado</option>
                  <option value="Creciendo">🌿 Creciendo</option>
                  <option value="Listo para cosechar">✅ Listo para cosechar</option>
                </select>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Notas (opcional)</label><textarea value={plantForm.notes} onChange={e => setPlantForm({...plantForm, notes: e.target.value})} rows={2} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" placeholder="Variedad, cuidados especiales..." /></div>
              <div onClick={handleAddPlant} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors text-center cursor-pointer">Agregar Planta</div>
            </div>
          </div>
          <div onClick={() => setCurrentView('community')} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center cursor-pointer mb-8">Ver Vista Comunitaria</div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-green-800 mb-4">Mis Plantas — Bancal {currentUser.sector}</h2>
            {myPlants.length === 0 ? <p className="text-gray-500 text-center py-8">Aún no has registrado plantas.</p> : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myPlants.map(plant => (
                  <div key={plant.id} className="border-2 border-green-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="text-4xl mb-2 text-center">{getPlantIcon(plant.type)}</div>
                    <h3 className="font-bold text-lg text-center text-green-800">{plant.type === 'Otro' ? plant.customType : plant.type}</h3>
                    <div className="mt-2">
                      {editingPlantId === plant.id ? (
                        <div className="space-y-2">
                          <select value={plant.status} onChange={e => handleUpdatePlantStatus(plant.id, e.target.value)} className="w-full px-2 py-1 text-sm border border-green-300 rounded-lg">
                            <option value="Sembrado">🌱 Sembrado</option>
                            <option value="Creciendo">🌿 Creciendo</option>
                            <option value="Listo para cosechar">✅ Listo para cosechar</option>
                          </select>
                          <div onClick={() => setEditingPlantId(null)} className="w-full bg-gray-300 text-gray-700 text-xs py-1 rounded text-center cursor-pointer">Cancelar</div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-green-700 font-medium">Estado: {plant.status}</p>
                          <div onClick={() => setEditingPlantId(plant.id)} className="text-blue-600 hover:text-blue-800 cursor-pointer"><Edit2 size={14} /></div>
                        </div>
                      )}
                    </div>
                    {plant.notes && <p className="text-sm text-gray-500 mt-2 italic">{plant.notes}</p>}
                    <div className="mt-4 pt-4 border-t border-green-200">
                      {deletingPlantId === plant.id ? (
                        <div className="bg-red-50 border-2 border-red-300 rounded-lg p-3 space-y-2">
                          <p className="text-sm text-red-800 font-semibold text-center">¿Seguro que quieres eliminar esta planta?</p>
                          <div className="grid grid-cols-2 gap-2">
                            <div onClick={() => handleDeletePlant(plant.id)} className="bg-red-500 text-white text-sm py-2 rounded-lg text-center cursor-pointer font-semibold">Sí, Eliminar</div>
                            <div onClick={() => setDeletingPlantId(null)} className="bg-gray-300 text-gray-700 text-sm py-2 rounded-lg text-center cursor-pointer">Cancelar</div>
                          </div>
                        </div>
                      ) : plant.sharedQuantity ? (
                        <div className="space-y-2">
                          <div className="bg-emerald-50 p-3 rounded-lg">
                            <p className="text-sm text-emerald-800 font-semibold mb-2"><Share2 className="inline w-4 h-4 mr-1" />Compartiendo: {plant.sharedQuantity}</p>
                            <WhatsAppBtn number={plant.sharedContact} />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div onClick={() => handleUnshareFood(plant.id)} className="bg-orange-500 text-white text-sm py-2 rounded-lg hover:bg-orange-600 text-center cursor-pointer">Ya Entregado</div>
                            <div onClick={() => setDeletingPlantId(plant.id)} className="bg-red-500 text-white text-sm py-2 rounded-lg hover:bg-red-600 text-center cursor-pointer">Eliminar</div>
                          </div>
                        </div>
                      ) : sharingPlantId === plant.id ? (
                        <div className="space-y-2">
                          <select id={`qty-${plant.id}`} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg">
                            <option value="">¿Cuánto compartir?</option>
                            {[1,2,3,4,5,6,7,8,9,10,15,20,25,30,50].map(n => <option key={n} value={`${n} ${n===1?'unidad':'unidades'}`}>{n} {n===1?'unidad':'unidades'}</option>)}
                          </select>
                          <input type="tel" id={`contact-${plant.id}`} placeholder="Número WhatsApp (ej: 56912345678)" className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
                          <div onClick={() => {
                            const qty = (document.getElementById(`qty-${plant.id}`) as HTMLSelectElement).value;
                            const contact = (document.getElementById(`contact-${plant.id}`) as HTMLInputElement).value;
                            if (qty && contact) { handleSharePlant(plant.id, qty, contact); setSharingPlantId(null); }
                            else { alert('Por favor completa la cantidad y el contacto'); }
                          }} className="w-full bg-emerald-600 text-white text-sm py-2 rounded-lg hover:bg-emerald-700 text-center cursor-pointer">Confirmar y Compartir</div>
                          <div className="grid grid-cols-2 gap-2">
                            <div onClick={() => setSharingPlantId(null)} className="bg-gray-300 text-gray-700 text-sm py-2 rounded-lg text-center cursor-pointer">Cancelar</div>
                            <div onClick={() => setDeletingPlantId(plant.id)} className="bg-red-500 text-white text-sm py-2 rounded-lg hover:bg-red-600 text-center cursor-pointer">Eliminar</div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <div onClick={() => setSharingPlantId(plant.id)} className="bg-emerald-600 text-white text-sm py-2 rounded-lg hover:bg-emerald-700 text-center cursor-pointer">Compartir</div>
                          <div onClick={() => setDeletingPlantId(plant.id)} className="bg-red-500 text-white text-sm py-2 rounded-lg hover:bg-red-600 text-center cursor-pointer">Eliminar</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ─── COMMUNITY ──────────────────────────────────────────
  if (currentView === 'community') {
    const sharedPlants = plants.filter(p => p.sharedQuantity);
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
        <nav className="bg-emerald-700 text-white p-4 shadow-lg">
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2"><Leaf className="w-8 h-8" /><div><h1 className="text-xl font-bold">Vista Comunitaria</h1><p className="text-sm text-emerald-100">Bienvenido/a, {currentUser.name}</p></div></div>
            <div className="flex gap-2">
              {currentUser.type === 'cultivator' && <div onClick={() => setCurrentView('cultivator')} className="flex items-center gap-2 bg-emerald-600 px-4 py-2 rounded-lg hover:bg-emerald-800 cursor-pointer"><User size={20} />Mi Panel</div>}
              <div onClick={handleLogout} className="flex items-center gap-2 bg-emerald-600 px-4 py-2 rounded-lg hover:bg-emerald-800 cursor-pointer"><LogOut size={20} />Salir</div>
            </div>
          </div>
        </nav>
        <div className="container mx-auto px-4 py-8">
          {announcements.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg p-5 mb-6">
              <h3 className="text-base font-bold text-gray-700 flex items-center gap-2 mb-3"><Megaphone size={18} className="text-blue-500" />Avisos del Comité</h3>
              <AnnouncementsPanel />
            </div>
          )}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-emerald-800 mb-4 flex items-center gap-2"><Share2 className="w-6 h-6" />Alimentos Disponibles para Compartir</h2>
            {sharedPlants.length === 0 ? <p className="text-gray-500 text-center py-8">No hay alimentos disponibles en este momento</p> : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sharedPlants.map(plant => (
                  <div key={plant.id} className="border-2 border-emerald-200 rounded-lg p-4 bg-emerald-50">
                    <div className="text-3xl mb-2 text-center">{getPlantIcon(plant.type)}</div>
                    <h3 className="font-bold text-lg text-emerald-800 text-center">{plant.type === 'Otro' ? plant.customType : plant.type}</h3>
                    <p className="text-sm text-gray-700 mt-2 text-center font-medium">Cantidad: {plant.sharedQuantity}</p>
                    <p className="text-sm text-gray-600 mt-1 text-center">Bancal: {plant.sector}</p>
                    <div className="mt-3"><WhatsAppBtn number={plant.sharedContact} /></div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-green-800 mb-4 flex items-center gap-2"><Sprout className="w-6 h-6" />¿Qué se está Cultivando?</h2>
            {plants.length === 0 ? <p className="text-gray-500 text-center py-8">Aún no hay plantas registradas</p> : (
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                {plants.map(plant => (
                  <div key={plant.id} className="border-2 border-green-200 rounded-lg p-4 hover:shadow-md transition-all hover:scale-105 text-center">
                    <div className="text-4xl mb-2">{getPlantIcon(plant.type)}</div>
                    <h3 className="font-bold text-green-800">{plant.type === 'Otro' ? plant.customType : plant.type}</h3>
                    <p className="text-xs text-gray-500 mt-1">Bancal: {plant.sector}</p>
                    <p className="text-sm text-green-700 font-medium mt-2">{plant.status}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}