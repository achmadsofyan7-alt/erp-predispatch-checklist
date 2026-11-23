import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';

// Data Awal Master Produk (Fallback jika koneksi belum ada)
const DEFAULT_PRODUCTS = [
  { id: '1', product_code: 'KSM-BFW-01', product_name: 'Brightening Facial Wash 100ml', packaging_type: 'Tube 100ml' },
  { id: '2', product_code: 'KSM-DCR-30', product_name: 'UV Glow Day Cream SPF 30', packaging_type: 'Pot 50g' },
  { id: '3', product_code: 'KSM-TNG-15', product_name: 'Clarifying Toner Glow 150ml', packaging_type: 'Botol 150ml' },
  { id: '4', product_code: 'KSM-SRM-21', product_name: 'Niacinamide Barrier Serum 30ml', packaging_type: 'Dropper 30ml' },
];

// Data Awal Baris Verifikasi (Demo awal sesuai formulir asli)
const INITIAL_ROWS = [
  {
    id: 'row-1',
    row_number: 1,
    time: '08:30',
    product_name: 'Brightening Facial Wash 100ml',
    sku: 'KSM-BFW-01',
    batch_number: 'FC-26-11',
    qc_analysis_number: 'QC-1092',
    qa_release_date: '15/11/2026',
    checks: [true, true, true, true, true, true, true, true],
    checker_name: 'Fendi',
    checker_time: '08:35 WIB',
    spv_name: 'Harris',
    spv_time: '08:40 WIB',
    apj_name: 'apt. Fireli, S.Farm.',
    apj_time: '08:45 WIB',
    apj_sipa: '19920815/SIPA_32.73/2022/3012',
    row_status: 'APJ_APPROVED',
    discrepancy_notes: ''
  },
  {
    id: 'row-2',
    row_number: 2,
    time: '09:05',
    product_name: 'UV Glow Day Cream SPF 30',
    sku: 'KSM-DCR-30',
    batch_number: 'DC-26-04',
    qc_analysis_number: 'QC-1099',
    qa_release_date: '16/11/2026',
    checks: [true, true, true, true, true, true, true, true],
    checker_name: 'Lutfi',
    checker_time: '09:10 WIB',
    spv_name: 'Harris',
    spv_time: '09:15 WIB',
    apj_name: '',
    apj_time: '',
    apj_sipa: '',
    row_status: 'SPV_VERIFIED',
    discrepancy_notes: ''
  },
  {
    id: 'row-3',
    row_number: 3,
    time: '09:12',
    product_name: 'Clarifying Toner Glow 150ml',
    sku: 'KSM-TNG-15',
    batch_number: 'TG-26-08',
    qc_analysis_number: 'QC-1102',
    qa_release_date: '16/11/2026',
    checks: [true, true, false, true, true, true, true, true], // Poin 3 TS
    checker_name: 'Fendi',
    checker_time: '09:14 WIB',
    spv_name: '',
    spv_time: '',
    apj_name: '',
    apj_time: '',
    apj_sipa: '',
    row_status: 'REJECTED',
    discrepancy_notes: 'Poin 3: Seal pelindung luar bocor/rusak saat inspeksi fisik.'
  },
  {
    id: 'row-4',
    row_number: 4,
    time: '09:30',
    product_name: 'Niacinamide Barrier Serum 30ml',
    sku: 'KSM-SRM-21',
    batch_number: 'SR-26-21',
    qc_analysis_number: 'QC-1108',
    qa_release_date: '16/11/2026',
    checks: [true, true, true, true, true, true, true, true],
    checker_name: 'Lutfi',
    checker_time: '09:32 WIB',
    spv_name: '',
    spv_time: '',
    apj_name: '',
    apj_time: '',
    apj_sipa: '',
    row_status: 'SUBMITTED',
    discrepancy_notes: ''
  }
];

// Daftar Tim Karyawan Resmi Checklist (PT. Roi Surya Prima Farma)
const DEFAULT_USERS = [
  { id: 'usr-1', name: 'Fendi', role: 'checker', roleLabel: 'Checker', badge: 'CHK-01' },
  { id: 'usr-2', name: 'Lutfi', role: 'checker', roleLabel: 'Checker', badge: 'CHK-02' },
  { id: 'usr-3', name: 'Harris', role: 'supervisor', roleLabel: 'Supervisor', badge: 'SPV-01' },
  { id: 'usr-4', name: 'apt. Fireli, S.Farm.', role: 'apj', roleLabel: 'APJ', sipa: '19920815/SIPA_32.73/2022/3012', badge: 'APJ-01' },
];

export default function App() {
  // ============================================================
  // STATE: Tim Karyawan & User Aktif
  // ============================================================
  const [users, setUsers] = useState(DEFAULT_USERS);
  const [activeUserId, setActiveUserId] = useState('usr-1'); // Default Fendi (Checker)

  // Ambil profil user aktif
  const activeUser = users.find(u => u.id === activeUserId) || users[0];
  const activeRole = activeUser.role;

  // ============================================================
  // STATE: Sistem PIN Autentikasi (CPKB-compliant)
  // ============================================================
  // PIN yang sudah ditetapkan per akun (di produksi ini dari Supabase)
  const [userPins] = useState({
    'usr-1': '1234',  // Fendi CHK-01
    'usr-2': '2345',  // Lutfi CHK-02
    'usr-3': '3456',  // Harris SPV-01
    'usr-4': '4567',  // Fireli APJ-01
  });
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingSwitchUserId, setPendingSwitchUserId] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinAttempts, setPinAttempts] = useState(0);
  const [isAddUserPinRequired, setIsAddUserPinRequired] = useState(false);

  // Handler: Minta ganti profil — tampilkan PIN pad dulu
  const handleRequestSwitch = (newUserId) => {
    if (newUserId === activeUserId) return;
    setPendingSwitchUserId(newUserId);
    setPinInput('');
    setPinError('');
    setIsAddUserPinRequired(false);
    setIsPinModalOpen(true);
  };

  // Handler: Submit PIN untuk verifikasi akses
  const handlePinSubmit = () => {
    const targetId = isAddUserPinRequired ? activeUserId : pendingSwitchUserId;
    const correctPin = userPins[targetId] || '0000';
    if (pinInput === correctPin) {
      setPinAttempts(0);
      setPinError('');
      setIsPinModalOpen(false);
      if (!isAddUserPinRequired) {
        setActiveUserId(pendingSwitchUserId);
      } else {
        setIsUserModalOpen(true);
      }
      setPinInput('');
    } else {
      const newAttempts = pinAttempts + 1;
      setPinAttempts(newAttempts);
      setPinInput('');
      if (newAttempts >= 3) {
        setPinError('⛔ 3x salah. Hubungi Supervisor untuk reset akses.');
      } else {
        setPinError(`PIN salah. Sisa percobaan: ${3 - newAttempts}x`);
      }
    }
  };

  // Handler: Tombol PIN pad angka
  const handlePinKey = (digit) => {
    if (pinAttempts >= 3) return;
    if (pinInput.length < 4) {
      const newPin = pinInput + digit;
      setPinInput(newPin);
      if (newPin.length === 4) {
        // Auto submit saat 4 digit terisi
        const targetId = isAddUserPinRequired ? activeUserId : pendingSwitchUserId;
        const correctPin = userPins[targetId] || '0000';
        if (newPin === correctPin) {
          setPinAttempts(0);
          setPinError('');
          setIsPinModalOpen(false);
          if (!isAddUserPinRequired) {
            setActiveUserId(pendingSwitchUserId);
          } else {
            setIsUserModalOpen(true);
          }
          setPinInput('');
        } else {
          const newAttempts = pinAttempts + 1;
          setPinAttempts(newAttempts);
          setPinInput('');
          if (newAttempts >= 3) {
            setPinError('⛔ 3x salah. Hubungi Supervisor untuk reset akses.');
          } else {
            setPinError(`PIN salah. Sisa percobaan: ${3 - newAttempts}x`);
          }
        }
      }
    }
  };

  const handlePinBackspace = () => {
    setPinInput(prev => prev.slice(0, -1));
    if (pinError && pinAttempts < 3) setPinError('');
  };

  // Handler: Buka Kelola Tim (butuh PIN Supervisor/APJ)
  const handleRequestUserModal = () => {
    if (activeRole !== 'supervisor' && activeRole !== 'apj') {
      alert('Kelola Tim hanya dapat diakses oleh Supervisor atau APJ. Silakan ganti profil terlebih dahulu.');
      return;
    }
    setIsAddUserPinRequired(true);
    setPinInput('');
    setPinError('');
    setPinAttempts(0);
    setIsPinModalOpen(true);
  };

  // State Modal Tambah Karyawan Baru
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState('checker');
  const [newUserBadge, setNewUserBadge] = useState('');
  const [newUserSipa, setNewUserSipa] = useState('');

  // State Data
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // State Form Checker Baru
  const [selectedProductId, setSelectedProductId] = useState(DEFAULT_PRODUCTS[0]?.id || '');
  const [batchNumber, setBatchNumber] = useState('');
  const [qcAnalysisNumber, setQcAnalysisNumber] = useState('');
  const [qaReleaseDate, setQaReleaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [discrepancyNotes, setDiscrepancyNotes] = useState('');
  
  // 8 Parameter Fisik (null = Netral/Belum dipilih - Opsi A, true = S, false = TS)
  const [checks, setChecks] = useState([null, null, null, null, null, null, null, null]);

  // State Modal Disposisi Mutu Karantina
  const [isDispositionModalOpen, setIsDispositionModalOpen] = useState(false);
  const [selectedDispositionRow, setSelectedDispositionRow] = useState(null);
  const [dispositionType, setDispositionType] = useState('REWORK');
  const [dispositionNotes, setDispositionNotes] = useState('');

  // Log Audit Trail
  const [auditLogs, setAuditLogs] = useState([
    {
      id: 'log-1',
      time: '09:32 WIB',
      user: 'Checker Lutfi',
      action: 'mengunggah formulir verifikasi fisik untuk Bets SR-26-21 (Barrier Serum 30ml).',
      badge: 'Diteruskan ke SPV',
      theme: 'blue'
    },
    {
      id: 'log-2',
      time: '09:15 WIB',
      user: 'Supervisor Harris',
      action: 'menyelesaikan tinjauan baris Bets DC-26-04 (Day Cream 50g) dan menaikkan ke antrean APJ.',
      badge: 'Verifikasi SPV Lulus',
      theme: 'peach'
    },
    {
      id: 'log-3',
      time: '09:14 WIB',
      user: 'PERINGATAN DEVIASI (Checker Fendi)',
      action: 'mencatat ketidaksesuaian pada Bets TG-26-08 (Poin 3: Seal pelindung luar bocor).',
      badge: 'HOLD KARANTINA',
      theme: 'rose'
    },
    {
      id: 'log-4',
      time: '08:45 WIB',
      user: 'APJ apt. Fireli, S.Farm.',
      action: 'menyematkan stempel otorisasi digital rilis batch resmi untuk Bets FC-26-11 (Facial Wash).',
      badge: 'SIPA: 19920815/SIPA_32.73/2022/3012',
      theme: 'mint'
    }
  ]);

  // Muat data master produk dari Supabase jika terhubung
  useEffect(() => {
    async function fetchMasterProducts() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('master_products')
            .select('*')
            .eq('is_active', true);
          if (!error && data && data.length > 0) {
            setProducts(data);
            setSelectedProductId(data[0].id);
          }
        } catch (err) {
          console.warn('Gagal memuat master produk dari Supabase:', err);
        }
      }
    }
    fetchMasterProducts();
  }, []);

  // Handler Tombol Checklist 8-Poin (Opsi A)
  const handleCheckToggle = (index, value) => {
    const newChecks = [...checks];
    newChecks[index] = value;
    setChecks(newChecks);
  };

  // Jalan pintas untuk Checker: Tandai Semua Sesuai setelah cek fisik
  const handlePassAllChecks = () => {
    setChecks([true, true, true, true, true, true, true, true]);
  };

  // Cek apakah ada nilai TS di 8 parameter
  const hasDiscrepancy = checks.some(c => c === false);
  const isAllChecked = checks.every(c => c !== null);

  // Submit Form Checker
  const handleAddRow = (e) => {
    e.preventDefault();
    if (!batchNumber || !qcAnalysisNumber) {
      alert('Mohon isi Nomor Bets dan No. Analisa QC terlebih dahulu!');
      return;
    }
    if (!isAllChecked) {
      alert('Sesuai SOP Mutu (Opsi A): Seluruh 8 Parameter Pemeriksaan Fisik wajib diverifikasi (S atau TS) sebelum diserahkan ke SPV!');
      return;
    }
    if (hasDiscrepancy && !discrepancyNotes.trim()) {
      alert('PENTING: Terdapat parameter Tidak Sesuai (TS). Harap cantumkan alasan temuan pada kolom catatan!');
      return;
    }

    const selectedProduct = products.find(p => p.id === selectedProductId) || products[0];
    const newRowId = `row-${Date.now()}`;
    const nowTimeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    const newRow = {
      id: newRowId,
      row_number: rows.length + 1,
      time: nowTimeStr,
      product_name: selectedProduct.product_name,
      sku: selectedProduct.product_code || 'SKU-KSM',
      batch_number: batchNumber.toUpperCase(),
      qc_analysis_number: qcAnalysisNumber.toUpperCase(),
      qa_release_date: qaReleaseDate,
      checks: [...checks],
      checker_name: activeUser.name,
      checker_time: nowTimeStr,
      spv_name: '',
      spv_time: '',
      apj_name: '',
      apj_time: '',
      apj_sipa: '',
      row_status: hasDiscrepancy ? 'REJECTED' : 'SUBMITTED',
      discrepancy_notes: discrepancyNotes
    };

    setRows([newRow, ...rows]);

    // Tambah Log Audit
    const newAudit = {
      id: `log-${Date.now()}`,
      time: nowTimeStr,
      user: hasDiscrepancy ? `PERINGATAN DEVIASI (${activeUser.name})` : `Checker ${activeUser.name}`,
      action: hasDiscrepancy
        ? `menemukan ketidaksesuaian pada Bets ${batchNumber.toUpperCase()} (${selectedProduct.product_name}). Otomatis masuk status KARANTINA.`
        : `menyelesaikan verifikasi fisik Bets ${batchNumber.toUpperCase()} (${selectedProduct.product_name}) dan meneruskan ke antrean SPV.`,
      badge: hasDiscrepancy ? 'HOLD KARANTINA' : 'Diteruskan ke SPV',
      theme: hasDiscrepancy ? 'rose' : 'blue'
    };
    setAuditLogs([newAudit, ...auditLogs]);

    // Reset Form
    setBatchNumber('');
    setQcAnalysisNumber('');
    setDiscrepancyNotes('');
    setChecks([null, null, null, null, null, null, null, null]);
  };

  // Handler Paraf SPV (1-Klik)
  const handleSpvApprove = (rowId) => {
    const nowTimeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setRows(rows.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          spv_name: activeUser.name,
          spv_time: nowTimeStr,
          row_status: 'SPV_VERIFIED'
        };
      }
      return row;
    }));

    const targetRow = rows.find(r => r.id === rowId);
    const newAudit = {
      id: `log-${Date.now()}`,
      time: nowTimeStr,
      user: `Supervisor ${activeUser.name}`,
      action: `telah memverifikasi dan membubuhkan paraf digital untuk Bets ${targetRow?.batch_number}. Diteruskan ke APJ.`,
      badge: 'Verifikasi SPV Lulus',
      theme: 'peach'
    };
    setAuditLogs([newAudit, ...auditLogs]);
  };

  // Handler Otorisasi Rilis APJ (1-Klik Resmi)
  const handleApjApprove = (rowId) => {
    const nowTimeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setRows(rows.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          apj_name: activeUser.name,
          apj_time: nowTimeStr,
          apj_sipa: activeUser.sipa || '19920815/SIPA_32.73/2022/3012',
          row_status: 'APJ_APPROVED'
        };
      }
      return row;
    }));

    const targetRow = rows.find(r => r.id === rowId);
    const newAudit = {
      id: `log-${Date.now()}`,
      time: nowTimeStr,
      user: `APJ ${activeUser.name}`,
      action: `menyematkan otorisasi rilis resmi pengeluaran barang jadi untuk Bets ${targetRow?.batch_number} (${targetRow?.product_name}).`,
      badge: 'RELEASED (SIAP KIRIM)',
      theme: 'mint'
    };
    setAuditLogs([newAudit, ...auditLogs]);
  };

  // Handler Buka Modal Disposisi Mutu Karantina
  const handleOpenDisposition = (row) => {
    setSelectedDispositionRow(row);
    setDispositionType('REWORK');
    setDispositionNotes('');
    setIsDispositionModalOpen(true);
  };

  // Handler Simpan Berita Acara Disposisi Mutu
  const handleSaveDisposition = () => {
    if (!dispositionNotes.trim()) {
      alert('Mohon cantumkan catatan tindakan koreksi / penanganan disposisi mutu!');
      return;
    }
    const nowTimeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const signer = `${activeUser.roleLabel} ${activeUser.name}`;

    const dispositionLabel = 
      dispositionType === 'REWORK' ? 'KEMAS ULANG (REWORK)' :
      dispositionType === 'REJECT_DESTROY' ? 'REJECT PEMUSNAHAN' : 'KONSESI QA';

    setRows(rows.map(r => {
      if (r.id === selectedDispositionRow.id) {
        return {
          ...r,
          disposition_action: dispositionLabel,
          disposition_notes: dispositionNotes,
          disposition_by: signer,
          disposition_time: nowTimeStr
        };
      }
      return r;
    }));

    // Tambah Catatan ke Audit Trail
    const newAudit = {
      id: `log-${Date.now()}`,
      time: nowTimeStr,
      user: `${signer} (Disposisi Mutu)`,
      action: `menerbitkan Berita Acara Disposisi untuk Bets ${selectedDispositionRow.batch_number}: "${dispositionLabel}". Catatan: ${dispositionNotes}`,
      badge: dispositionLabel,
      theme: dispositionType === 'REWORK' ? 'peach' : 'rose'
    };
    setAuditLogs([newAudit, ...auditLogs]);

    setIsDispositionModalOpen(false);
  };

  // Handler Tambah Karyawan Baru (Khusus Supervisor / APJ)
  const handleAddUser = (e) => {
    e.preventDefault();
    if (!newUserName.trim()) {
      alert('Mohon masukkan nama lengkap karyawan baru!');
      return;
    }
    const roleLabels = {
      checker: 'Checker',
      supervisor: 'Supervisor',
      apj: 'APJ'
    };
    const newId = `usr-${Date.now()}`;
    const badgeDefault = 
      newUserRole === 'checker' ? `CHK-0${users.filter(u => u.role === 'checker').length + 1}` :
      newUserRole === 'supervisor' ? `SPV-0${users.filter(u => u.role === 'supervisor').length + 1}` :
      `APJ-0${users.filter(u => u.role === 'apj').length + 1}`;

    const newUser = {
      id: newId,
      name: newUserName.trim(),
      role: newUserRole,
      roleLabel: roleLabels[newUserRole] || 'Karyawan',
      badge: newUserBadge.trim() || badgeDefault,
      sipa: newUserRole === 'apj' ? (newUserSipa.trim() || '19920815/SIPA_32.73/2022/3012') : ''
    };

    setUsers([...users, newUser]);

    // Catat ke Audit Trail
    const nowTimeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const newAudit = {
      id: `log-${Date.now()}`,
      time: nowTimeStr,
      user: `${activeUser.name} (${activeUser.roleLabel})`,
      action: `mendaftarkan akun tim baru: ${newUser.name} sebagai ${newUser.roleLabel} (${newUser.badge}).`,
      badge: '+ TIM BARU',
      theme: 'blue'
    };
    setAuditLogs([newAudit, ...auditLogs]);

    setNewUserName('');
    setNewUserBadge('');
    setNewUserSipa('');
    setIsUserModalOpen(false);
    alert(`Sukses! Akun karyawan "${newUser.name}" (${newUser.roleLabel}) berhasil ditambahkan dan langsung aktif.`);
  };

  // Perhitungan KPI
  const countTotal = rows.length;
  const countWaitingSpv = rows.filter(r => r.row_status === 'SUBMITTED').length;
  const countWaitingApj = rows.filter(r => r.row_status === 'SPV_VERIFIED').length;
  const countApproved = rows.filter(r => r.row_status === 'APJ_APPROVED').length;
  const countRejected = rows.filter(r => r.row_status === 'REJECTED').length;
  const readinessPercent = countTotal > 0 ? Math.round((countApproved / countTotal) * 100) : 0;

  // Filter Baris Tabel
  const filteredRows = rows.filter(row => {
    const matchesSearch = row.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          row.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          row.qc_analysis_number.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    if (filterStatus === 'WAITING_SPV') return row.row_status === 'SUBMITTED';
    if (filterStatus === 'WAITING_APJ') return row.row_status === 'SPV_VERIFIED';
    if (filterStatus === 'RELEASED') return row.row_status === 'APJ_APPROVED';
    if (filterStatus === 'REJECTED') return row.row_status === 'REJECTED';
    return true;
  });

  return (
    <div className="text-slate-text antialiased min-h-screen flex flex-col font-['Inter',sans-serif] overflow-x-hidden selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* ====================================================================
          TOP APP / ERP HEADER BAR (Glassmorphism & Crisp Topbar)
         ==================================================================== */}
      <header className="w-full bg-white/90 backdrop-blur-md sticky top-0 z-40 border-b border-border/80 px-4 lg:px-8 py-3 flex items-center justify-between shadow-xs min-w-0">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo to-indigo-dark text-white flex items-center justify-center font-extrabold text-base shadow-sm">
            R
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-text">PT. ROI</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-soft text-emerald border border-emerald/20">
                RSPF
              </span>
              {isSupabaseConfigured ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-soft text-emerald border border-emerald/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse"></span> Supabase Terhubung
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-soft text-amber border border-amber/20">
                  ○ Mode Standalone
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-muted font-medium">ERP – Checklist Verifikasi Status Produk Jadi Sebelum Pengiriman</p>
          </div>
        </div>

        {/* Right Header Utilities: Jam Realtime & Role Switcher */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 bg-slate-readonly/80 px-3 py-1.5 rounded-xl border border-border/70">
            <span className="material-symbols-outlined text-slate-muted text-[17px]">schedule</span>
            <span className="text-xs font-semibold text-slate-text font-mono">17 Nov 2026 • 14:32:08 WIB</span>
          </div>

          <div className="flex items-center gap-2.5 bg-white pl-2 pr-3.5 py-1.5 rounded-xl border border-border shadow-xs">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
              activeRole === 'apj' ? 'bg-emerald-soft text-emerald' :
              activeRole === 'supervisor' ? 'bg-violet-soft text-violet' :
              'bg-indigo-soft text-indigo'
            }`}>
              <span className="material-symbols-outlined text-[19px]">
                {activeRole === 'apj' ? 'verified' : activeRole === 'supervisor' ? 'shield_person' : 'person'}
              </span>
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[9.5px] text-slate-muted font-bold uppercase tracking-wider truncate">
                Profil Aktif ({activeUser.roleLabel})
              </span>
              {/* PIN-gated profile switcher — dropdown shows, but switch triggers PIN modal */}
              <select
                value={activeUserId}
                onChange={(e) => handleRequestSwitch(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-text border-none p-0 pr-3 focus:ring-0 cursor-pointer max-w-[170px] truncate"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.roleLabel}: {u.name} ({u.badge})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN CONTAINER (SIDEBAR + 5 BENTO SECTIONS)
         ==================================================================== */}
      <div className="flex flex-1 w-full min-w-0 max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-8 py-6 gap-5 overflow-x-auto">
        
        {/* SIDEBAR OPERASIONAL — Inter Style Glass Nav */}
        <aside className="hidden xl:flex flex-col w-[274px] min-w-[274px] shrink-0 gap-4 self-start sticky top-[70px]">
          <div className="bento-card p-4 flex flex-col gap-2">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-muted/80 px-2.5 mb-1">Modul Operasional</span>
            <nav className="flex flex-col gap-1">
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-soft to-indigo-50 text-indigo-dark font-bold border border-indigo-200/60 shadow-xs transition-all">
                <div className="w-7 h-7 rounded-lg bg-indigo text-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[16px]">fact_check</span>
                </div>
                <span className="text-xs">Pre-Dispatch Release</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-muted hover:bg-slate-readonly hover:text-indigo transition-all font-semibold text-xs">
                <div className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px] text-slate-muted">inventory_2</span>
                </div>
                <span>Antrean Batch</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-muted hover:bg-slate-readonly hover:text-amber transition-all font-semibold text-xs">
                <div className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px] text-slate-muted">scale</span>
                </div>
                <span>Timbangan</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-muted hover:bg-slate-readonly hover:text-rose transition-all font-semibold text-xs">
                <div className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px] text-slate-muted">rule_folder</span>
                </div>
                <span>Karantina Mutu</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-muted hover:bg-slate-readonly hover:text-emerald transition-all font-semibold text-xs">
                <div className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px] text-slate-muted">verified</span>
                </div>
                <span>Validasi CoA Lab</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-muted hover:bg-slate-readonly hover:text-slate-text transition-all font-semibold text-xs">
                <div className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px] text-slate-muted">history_edu</span>
                </div>
                <span>Log Jejak Audit (ALCOA+)</span>
              </a>
            </nav>
          </div>

          {/* Terminal Card */}
          <div className="bento-card p-4 border border-indigo-100 flex flex-col gap-2.5 bg-gradient-to-br from-white to-indigo-soft/30">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-lg bg-indigo-soft text-indigo flex items-center justify-center shadow-xs">
                <span className="material-symbols-outlined text-[18px]">warehouse</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-soft text-emerald border border-emerald/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse"></span> ONLINE
              </span>
            </div>
            <div>
              <h4 className="text-xs uppercase font-extrabold text-slate-text tracking-wide">Terminal-04 Active</h4>
              <p className="text-[11px] text-slate-muted mt-0.5">Gudang Produk Jadi Kosmetik</p>
            </div>
          </div>

          {/* Otoritas Validasi Bertugas */}
          <div className="bento-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-soft flex items-center justify-center text-amber shadow-xs">
                  <span className="material-symbols-outlined text-[16px]">manage_accounts</span>
                </div>
                <h3 className="text-xs font-bold text-slate-text">Otoritas Bertugas</h3>
              </div>
              <button
                type="button"
                onClick={handleRequestUserModal}
                className="text-[11px] font-bold text-indigo hover:text-indigo-dark transition-all flex items-center gap-1 bg-indigo-soft px-2 py-1 rounded-lg border border-indigo-200/60"
                title="Kelola & Tambah Akun Karyawan (Butuh PIN)"
              >
                <span className="material-symbols-outlined text-[13px]">group_add</span>
                <span>Kelola Tim</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {/* Supervisor */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-readonly/60 border border-border/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-violet-soft flex items-center justify-center text-violet shrink-0">
                    <span className="material-symbols-outlined text-[15px]">verified_user</span>
                  </div>
                  <div className="truncate">
                    <h4 className="text-xs font-bold text-slate-text">
                      {users.find(u => u.role === 'supervisor')?.name || 'Harris'}
                    </h4>
                    <p className="text-[9.5px] text-slate-muted truncate">Supervisor Gudang ({users.find(u => u.role === 'supervisor')?.badge || 'SPV-01'})</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-soft text-emerald">READY</span>
              </div>

              {/* APJ */}
              <div className="p-2.5 rounded-xl bg-slate-readonly/60 border border-border/80 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-soft flex items-center justify-center text-emerald shrink-0">
                      <span className="material-symbols-outlined text-[15px]">medical_services</span>
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-bold text-slate-text truncate">
                        {users.find(u => u.role === 'apj')?.name || 'apt. Fireli, S.Farm.'}
                      </h4>
                      <p className="text-[9px] font-semibold text-emerald uppercase tracking-wider">
                        APJ ({users.find(u => u.role === 'apj')?.badge || 'APJ-01'})
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-muted text-[16px] shrink-0">policy</span>
                </div>
                <div className="bg-white px-2 py-1 rounded-md flex items-center justify-between text-[10px] border border-border/60">
                  <span className="text-[9px] text-slate-muted font-bold uppercase">SIPA:</span>
                  <span 
                    className="font-mono text-[9px] font-semibold text-slate-text truncate ml-1" 
                    title={users.find(u => u.role === 'apj')?.sipa || '19920815/SIPA_32.73/2022/3012'}
                  >
                    {users.find(u => u.role === 'apj')?.sipa?.slice(0, 16) || '19920815/SIPA...'}...
                  </span>
                </div>
              </div>

              {/* Checkers Badge List */}
              <div className="p-2.5 rounded-xl bg-slate-readonly/60 border border-border/80 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-muted uppercase">
                  <span>Petugas Checker ({users.filter(u => u.role === 'checker').length})</span>
                  <span className="text-indigo">Staging Bay</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {users.filter(u => u.role === 'checker').map(chk => (
                    <span 
                      key={chk.id} 
                      className={`px-2 py-0.5 rounded-md text-[9.5px] font-semibold border ${
                        activeUserId === chk.id 
                          ? 'bg-indigo-soft text-indigo-dark border-indigo-300 font-bold' 
                          : 'bg-white text-slate-text border-border'
                      }`}
                    >
                      {chk.name} ({chk.badge})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN DASHBOARD CONTENT — takes remaining space, never overflows */}
        <main className="flex-1 min-w-0 flex flex-col gap-5 overflow-hidden">
          
          {/* ====================================================================
              3. RINGKASAN DISPATCH HARI INI (Top Overview Bento)
             ==================================================================== */}
          <section className="bento-card p-6 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-soft flex items-center justify-center text-indigo-dark shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">query_stats</span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-text">Ringkasan Dispatch Hari Ini</h3>
                  <span className="text-xs text-slate-muted">17 NOV 2026 • Realtime Sync Gudang Kosmetik</span>
                </div>
              </div>

              {/* Progress Bar Kesiapan Armada */}
              <div className="flex items-center gap-3 bg-white/90 px-4 py-2 rounded-2xl border border-border shadow-xs">
                <span className="text-xs font-bold text-slate-text">Kesiapan Armada:</span>
                <span className="font-mono font-bold text-xs text-emerald">{readinessPercent}% ({countApproved}/{countTotal} Baris)</span>
                <div className="w-28 sm:w-36 h-2.5 rounded-full bg-slate-readonly overflow-hidden p-0.5 border border-border/60">
                  <div className="h-full rounded-full bg-emerald transition-all duration-300" style={{ width: `${readinessPercent}%` }}></div>
                </div>
              </div>
            </div>

            {/* Grid Metric Badges: 5 Tiles across full width */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
              <div className="kpi-card flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-indigo-soft flex items-center justify-center text-indigo-dark">
                  <span className="material-symbols-outlined text-[18px]">inventory</span>
                </div>
                <div className="mt-3">
                  <span className="kpi-label block">Total Diperiksa</span>
                  <span className="kpi-num text-slate-text">{countTotal} <span className="text-xs font-semibold text-slate-muted">Baris</span></span>
                </div>
              </div>

              <div className="kpi-card flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-violet-soft flex items-center justify-center text-violet">
                  <span className="material-symbols-outlined text-[18px]">hourglass_top</span>
                </div>
                <div className="mt-3">
                  <span className="kpi-label block">Menunggu SPV</span>
                  <span className="kpi-num text-violet">{countWaitingSpv} <span className="text-xs font-semibold text-slate-muted">Baris</span></span>
                </div>
              </div>

              <div className="kpi-card flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-amber-soft flex items-center justify-center text-amber">
                  <span className="material-symbols-outlined text-[18px]">approval</span>
                </div>
                <div className="mt-3">
                  <span className="kpi-label block">Menunggu APJ</span>
                  <span className="kpi-num text-amber">{countWaitingApj} <span className="text-xs font-semibold text-slate-muted">Baris</span></span>
                </div>
              </div>

              <div className="kpi-card border-emerald-300/80 bg-emerald-soft/30 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-emerald shadow-2xs">
                    <span className="material-symbols-outlined text-[18px]">verified</span>
                  </div>
                  <span className="badge st-selesai">SIAP KIRIM</span>
                </div>
                <div className="mt-2">
                  <span className="kpi-num text-emerald">{countApproved} <span className="text-xs font-semibold text-emerald-800">Baris</span></span>
                  <p className="kpi-sub text-emerald-800">Tervalidasi APJ</p>
                </div>
              </div>

              <div className="kpi-card border-rose-300/80 bg-rose-soft/30 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-rose shadow-2xs">
                  <span className="material-symbols-outlined text-[18px]">report_problem</span>
                </div>
                <div className="mt-2">
                  <span className="kpi-label text-rose block">Deviasi (TS)</span>
                  <span className="kpi-num text-rose">{countRejected} <span className="text-xs font-semibold text-rose-800">Baris</span></span>
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================================
              1 & 2. CHECKLIST VERIFIKASI STATUS PRODUK JADI SEBELUM PENGIRIMAN
             ==================================================================== */}
          <section className="blueprint-hero">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-xs text-indigo shrink-0 border border-indigo-200">
                  <span className="material-symbols-outlined text-[30px]">verified_user</span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-xl lg:text-2xl font-extrabold text-slate-text tracking-tight">
                      Checklist Verifikasi Status Produk Jadi Sebelum Pengiriman
                    </h1>
                    <span className="cluster-pill">
                      <span className="cluster-dot" aria-hidden="true"></span>
                      OPEN - AKTIF
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap text-xs text-slate-muted font-medium mt-2">
                    <span className="bg-white/90 px-3 py-1.5 rounded-xl text-slate-text border border-border shadow-2xs">
                      No. Dok: <strong className="text-indigo font-mono">LOG-KSM-20261117-001</strong>
                    </span>
                    <span className="bg-white/90 px-3 py-1.5 rounded-xl text-slate-text border border-border shadow-2xs">
                      SOP Ref: <strong className="font-mono text-slate-text">003.00/0002/GDG/K</strong>
                    </span>
                    <span className="bg-white/90 px-3 py-1.5 rounded-xl text-slate-text border border-border shadow-2xs">
                      Tanggal: <strong>17 Nov 2026 (Shift 1)</strong>
                    </span>
                    <span className="bg-white/90 px-3 py-1.5 rounded-xl text-slate-text border border-border shadow-2xs">
                      Area: <strong>Gudang Produk Jadi Kosmetik</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn btn-primary btn-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                  <span>Ekspor Berita Acara</span>
                </button>
                <button
                  type="button"
                  onClick={() => alert('Label Staging Gudang Siap Dicetak ke Printer Zebra Barcode.')}
                  className="btn btn-soft btn-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">print</span>
                  <span>Cetak Label Staging</span>
                </button>
              </div>
            </div>
          </section>

          {/* ====================================================================
              5. FORM INPUT VERIFIKASI FISIK (Full Width Bento Card)
             ==================================================================== */}
          <section className="bento-card p-6 lg:p-7 flex flex-col justify-between">
            <form onSubmit={handleAddRow} className="flex flex-col gap-5">
              <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-border shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-soft flex items-center justify-center text-emerald shadow-xs">
                    <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-text">Form Input Verifikasi Fisik</h2>
                    <p className="text-xs text-slate-muted font-medium">
                      Petugas Checker: <strong className="text-slate-text">{activeUser.name} ({activeUser.badge})</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handlePassAllChecks}
                  className="btn btn-emerald btn-sm"
                  title="Jalan pintas: Setujui semua jika fisik produk sempurna"
                >
                  <span className="material-symbols-outlined text-[16px]">done_all</span>
                  <span>Tandai Semua Sesuai</span>
                </button>
              </div>

              {/* 4 Kolom Field Input Sejajar Horisontal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3.5">
                <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-xl border border-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">Pilih Nama Produk</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full text-sm font-semibold text-slate-text border-none p-0 focus:ring-0 bg-transparent cursor-pointer"
                  >
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.product_name} ({p.packaging_type || 'Kemasan'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-xl border border-border shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">Nomor Bets</label>
                    <span className="badge st-selesai text-[10px]">WAJIB</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Contoh: FC-2026-11B"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    className="w-full text-sm font-bold font-mono text-slate-text border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-xl border border-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">No. Analisa QC (CoA)</label>
                  <input
                    type="text"
                    placeholder="Contoh: QC/KSM/26/1105"
                    value={qcAnalysisNumber}
                    onChange={(e) => setQcAnalysisNumber(e.target.value)}
                    className="w-full text-sm font-semibold font-mono text-slate-text border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-xl border border-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">Tanggal Lulus QA Rilis</label>
                  <input
                    type="date"
                    value={qaReleaseDate}
                    onChange={(e) => setQaReleaseDate(e.target.value)}
                    className="w-full text-sm font-semibold font-mono text-slate-text border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>
              </div>

              {/* 8 Parameter Fisik (4 Kolom Rapi) */}
              <div className="flex flex-col gap-2 mt-1">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-text">8 Matriks Parameter Verifikasi CPKB</span>
                  <span className="text-[11px] text-emerald-800 font-bold bg-emerald-soft px-2.5 py-0.5 rounded-full border border-emerald-200">
                    OPSI A: WAJIB DIPERIKSA
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-2.5">
                  {[
                    { title: '1. Kemasan & Labeling', sub: 'Kerapian shrink & stiker' },
                    { title: '2. Nomor Bets & Exp Date', sub: 'Cetak inkjet tajam & jelas' },
                    { title: '3. Belum Kadaluarsa', sub: 'Masa simpan aman & valid' },
                    { title: '4. Kesesuaian No QC', sub: 'Sesuai arsip lab QC' },
                    { title: '5. Stempel QA Release', sub: 'Stempel hijau pada label' },
                    { title: '6. Bebas Karantina', sub: 'Tidak ada label kuning hold' },
                    { title: '7. Bebas Fisik Reject', sub: 'Karton bersih tanpa cacat' },
                    { title: '8. Catatan Release QA', sub: 'Status tercatat released' },
                  ].map((item, idx) => (
                    <div key={idx} className="stage-card">
                      <div className="flex flex-col pr-1">
                        <span className="text-xs font-bold text-slate-text leading-snug">{item.title}</span>
                        <span className="text-[10px] text-slate-muted">{item.sub}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCheckToggle(idx, true)}
                          className={`h-8 px-2.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-0.5 transition ${
                            checks[idx] === true
                              ? 'bg-emerald text-white shadow-xs'
                              : 'bg-slate-readonly text-slate-muted hover:bg-emerald-soft hover:text-emerald-800'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]">check</span>S
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCheckToggle(idx, false)}
                          className={`h-8 px-2.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-0.5 transition ${
                            checks[idx] === false
                              ? 'bg-rose text-white shadow-xs'
                              : 'bg-slate-readonly text-slate-muted hover:bg-rose-soft hover:text-rose'
                          }`}
                        >
                          TS
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kolom Catatan jika ada TS */}
              {hasDiscrepancy && (
                <div className="flex flex-col gap-1.5 bg-rose-soft/80 p-3.5 rounded-2xl border border-rose-300">
                  <span className="text-xs font-bold text-rose flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">warning</span>
                    Catatan Temuan Ketidaksesuaian (Wajib Diisi):
                  </span>
                  <textarea
                    rows="2"
                    value={discrepancyNotes}
                    onChange={(e) => setDiscrepancyNotes(e.target.value)}
                    placeholder="Jelaskan detail parameter yang tidak sesuai (misal: kemasan bocor, nomor bets pudar)..."
                    className="w-full text-xs rounded-xl border border-rose-300 p-2.5 bg-white text-slate-text focus:ring-0"
                  />
                </div>
              )}

              {/* Tombol Simpan */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="btn btn-emerald w-full h-12 text-sm shadow-md"
                >
                  <span className="material-symbols-outlined text-[20px]">draw</span>
                  <span>Simpan Baris &amp; Kirim ke SPV (Paraf Otomatis Checker)</span>
                </button>
              </div>
            </form>
          </section>

          {/* ====================================================================
              BENTO 4: TABEL LEMBAR VERIFIKASI (Full Width Bento Card)
             ==================================================================== */}
          <section className="bento-card p-6 lg:p-7 flex flex-col gap-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-text">
                  Lembar Kerja Verifikasi Fisik Produk Jadi Sebelum Pengiriman
                </h3>
                <p className="text-xs text-slate-muted mt-0.5">
                  SOP: 003.00/0002/GDG/K • Formulir Resmi Kontrol Mutu Distribusi Kosmetik
                </p>
              </div>

              {/* Filter Pills & Search */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="nav-pills">
                  {[
                    { id: 'ALL', label: 'Semua', count: countTotal },
                    { id: 'WAITING_SPV', label: 'Menunggu SPV', count: countWaitingSpv },
                    { id: 'WAITING_APJ', label: 'Menunggu APJ', count: countWaitingApj },
                    { id: 'RELEASED', label: 'Rilis', count: countApproved },
                    { id: 'REJECTED', label: 'Karantina', count: countRejected }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterStatus(f.id)}
                      className={`nav-btn ${filterStatus === f.id ? 'active' : ''}`}
                    >
                      <span>{f.label}</span>
                      <span className="nav-count">{f.count}</span>
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari Bets / Produk / QC..."
                    className="h-10 pl-9 pr-4 rounded-xl bg-slate-readonly/80 border border-border text-xs text-slate-text placeholder-slate-muted focus:bg-white focus:border-indigo focus:ring-2 focus:ring-indigo/20 w-48 sm:w-56 transition"
                  />
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-slate-muted">search</span>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="w-full overflow-x-auto rounded-xl border border-border bg-white shadow-2xs">
              <table className="w-full text-left border-collapse text-xs min-w-[1050px]">
                <thead>
                  <tr className="bg-[#F8FAFC] text-slate-muted uppercase text-[10.5px] font-bold tracking-wider border-b border-border">
                    <th className="py-3 px-3.5 w-12 text-center whitespace-nowrap">No</th>
                    <th className="py-3 px-3.5 w-20 whitespace-nowrap">Waktu</th>
                    <th className="py-3 px-3.5 min-w-[200px]">Nama Produk</th>
                    <th className="py-3 px-3.5 min-w-[110px] font-mono whitespace-nowrap">No. Bets</th>
                    <th className="py-3 px-3.5 min-w-[110px] font-mono whitespace-nowrap">No. QC</th>
                    <th className="py-3 px-3.5 min-w-[100px] whitespace-nowrap">Tgl QA</th>
                    <th className="py-3 px-3.5 text-center min-w-[180px] whitespace-nowrap">8 Checkpoint Fisik</th>
                    <th className="py-3 px-3.5 min-w-[120px] whitespace-nowrap">Paraf Checker</th>
                    <th className="py-3 px-3.5 min-w-[120px] whitespace-nowrap">Paraf SPV</th>
                    <th className="py-3 px-3.5 min-w-[160px] whitespace-nowrap">Paraf APJ</th>
                    <th className="py-3 px-3.5 min-w-[140px] whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        row.row_status === 'APJ_APPROVED'
                          ? 'hover:bg-emerald-50/50'
                          : row.row_status === 'REJECTED'
                          ? 'bg-rose-50/40 hover:bg-rose-50/70'
                          : row.row_status === 'SPV_VERIFIED'
                          ? 'hover:bg-violet-50/50'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-4 px-3.5 font-mono text-slate-muted text-center whitespace-nowrap">
                        {String(row.row_number).padStart(2, '0')}
                      </td>
                      <td className="py-4 px-3.5 font-mono text-slate-text whitespace-nowrap">{row.time}</td>
                      <td className="py-4 px-3.5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-text leading-snug">{row.product_name}</span>
                          <span className="text-[11px] text-slate-muted">{row.sku}</span>
                          {row.discrepancy_notes && (
                            <span className="text-[10px] text-rose font-semibold mt-0.5">
                              ⚠️ {row.discrepancy_notes}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-3.5 font-mono font-bold text-slate-text whitespace-nowrap">{row.batch_number}</td>
                      <td className="py-4 px-3.5 font-mono text-slate-muted whitespace-nowrap">{row.qc_analysis_number}</td>
                      <td className="py-4 px-3.5 font-mono text-slate-muted whitespace-nowrap">{row.qa_release_date}</td>

                      {/* 8 Checkpoint Fisik Pills */}
                      <td className="py-4 px-3.5">
                        <div className="flex items-center justify-center gap-1.5 shrink-0">
                          {row.checks.map((isOk, cIdx) => (
                            <span
                              key={cIdx}
                              title={`Poin ${cIdx + 1}: ${isOk ? 'Sesuai (S)' : 'Tidak Sesuai (TS)'}`}
                              className={`w-5 h-5 rounded-full font-mono text-[10px] flex items-center justify-center font-bold shrink-0 ${
                                isOk
                                  ? 'bg-emerald-soft text-emerald-800 border border-emerald-200'
                                  : 'bg-rose text-white shadow-xs'
                              }`}
                            >
                              {isOk ? 'S' : 'TS'}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Paraf Checker */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-text">{row.checker_name}</span>
                          <span className="font-mono text-[10px] text-slate-muted">{row.checker_time}</span>
                        </div>
                      </td>

                      {/* Paraf SPV */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.spv_name ? (
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-text">{row.spv_name}</span>
                            <span className="font-mono text-[10px] text-slate-muted">{row.spv_time}</span>
                          </div>
                        ) : activeRole === 'supervisor' && row.row_status === 'SUBMITTED' ? (
                          <button
                            type="button"
                            onClick={() => handleSpvApprove(row.id)}
                            className="btn btn-violet btn-xs"
                          >
                            <span className="material-symbols-outlined text-[14px]">done_all</span>
                            <span>Paraf SPV</span>
                          </button>
                        ) : (
                          <span className="text-slate-muted text-[11px] italic">Menunggu SPV</span>
                        )}
                      </td>

                      {/* Paraf APJ */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.apj_name ? (
                          <div className="bg-emerald-soft/80 px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border border-emerald-200">
                            <span className="material-symbols-outlined text-emerald text-[16px]">verified</span>
                            <div className="flex flex-col leading-tight">
                              <span className="text-[10px] font-bold text-emerald-800">APPROVED APJ</span>
                              <span className="font-mono text-[9px] text-emerald-700">{row.apj_name} ({row.apj_time})</span>
                            </div>
                          </div>
                        ) : row.row_status === 'REJECTED' ? (
                          <div className="flex flex-col gap-1 items-start">
                            <span className="text-rose font-bold text-[11px] inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">lock</span>
                              DITAHAN (MUTU)
                            </span>
                            {/* Tombol Disposisi untuk SPV & APJ */}
                            {(activeRole === 'supervisor' || activeRole === 'apj') && !row.disposition_action && (
                              <button
                                type="button"
                                onClick={() => handleOpenDisposition(row)}
                                className="btn btn-rose btn-xs"
                              >
                                <span className="material-symbols-outlined text-[13px]">gavel</span>
                                <span>Disposisi Mutu</span>
                              </button>
                            )}
                            {row.disposition_action && (
                              <span className="text-[10px] text-slate-muted font-medium">
                                Oleh: {row.disposition_by?.split(' ')[0] || 'QA'}
                              </span>
                            )}
                          </div>
                        ) : activeRole === 'apj' && row.row_status === 'SPV_VERIFIED' ? (
                          <button
                            type="button"
                            onClick={() => handleApjApprove(row.id)}
                            className="btn btn-emerald btn-xs"
                          >
                            <span className="material-symbols-outlined text-[14px]">draw</span>
                            <span>Setujui APJ</span>
                          </button>
                        ) : (
                          <span className="text-slate-muted text-[11px] italic">
                            {row.row_status === 'SUBMITTED' ? 'Menunggu SPV' : 'Menunggu APJ'}
                          </span>
                        )}
                      </td>

                      {/* Badge Status Baris */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.row_status === 'APJ_APPROVED' && (
                          <span className="badge st-selesai">SIAP RILIS</span>
                        )}
                        {row.row_status === 'SPV_VERIFIED' && (
                          <span className="badge st-kirim">MENUNGGU APJ</span>
                        )}
                        {row.row_status === 'SUBMITTED' && (
                          <span className="badge st-spv">MENUNGGU SPV</span>
                        )}
                        {row.row_status === 'REJECTED' && (
                          <div className="flex flex-col items-start gap-1">
                            <span className="badge st-batal">KARANTINA</span>
                            {row.disposition_action && (
                              <span className="text-[10px] font-bold text-rose bg-white px-2 py-0.5 rounded-md border border-rose-200 shadow-2xs">
                                ↳ {row.disposition_action}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border text-slate-muted text-xs flex-wrap gap-2">
              <span className="font-medium">Menampilkan {filteredRows.length} dari {countTotal} Total Baris Verifikasi Bets Hari Ini</span>
            </div>
          </section>

          {/* ====================================================================
              BENTO 5: AUDIT TRAIL & LOG AKTIVITAS (Real-Time WIB)
             ==================================================================== */}
          <section className="bento-card p-6 lg:p-7 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-soft flex items-center justify-center text-indigo-dark shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">history</span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-text">Log Aktivitas &amp; Jejak Audit Kepatuhan CPKB (Real-Time WIB)</h3>
                  <p className="text-xs text-slate-muted">Integritas data kepatuhan BPOM teregistrasi otomatis</p>
                </div>
              </div>
              <div className="cluster-pill">
                <span className="cluster-dot" aria-hidden="true"></span>
                <span>Audit Trail Encrypted</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 mt-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white border border-border p-3.5 rounded-xl flex items-start gap-3.5 shadow-2xs transition hover:border-slate-300"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-readonly flex items-center justify-center text-slate-text shadow-2xs shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[16px]">
                      {log.theme === 'rose' ? 'warning' : log.theme === 'mint' ? 'verified' : 'edit_note'}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-1 text-xs">
                    <div className="text-slate-text">
                      <span className="font-mono font-bold text-slate-text">{log.time}</span> • <span className="font-bold">{log.user}</span> {log.action}
                    </div>
                    <span className="badge st-diminta text-[10.5px] shrink-0">
                      {log.badge}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* ====================================================================
          MODAL DIALOG: DISPOSISI MUTU PRODUK KARANTINA (SOP CPKB / BPOM)
         ==================================================================== */}
      {isDispositionModalOpen && selectedDispositionRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-rose-200 p-6 lg:p-7 flex flex-col gap-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-soft flex items-center justify-center text-rose shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">gavel</span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-text">Disposisi Mutu Produk Karantina</h3>
                  <p className="text-xs text-slate-muted">Prosedur Investigasi Deviasi Sesuai CPKB / BPOM</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDispositionModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-readonly hover:bg-slate-200 flex items-center justify-center text-slate-muted transition"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Product & Deviation Info */}
            <div className="bg-rose-soft/50 p-3.5 rounded-2xl border border-rose-200 flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between font-bold text-slate-text">
                <span>{selectedDispositionRow.product_name}</span>
                <span className="font-mono text-rose">Bets: {selectedDispositionRow.batch_number}</span>
              </div>
              <p className="text-[11px] text-rose font-medium">
                <strong>Temuan Deviasi:</strong> {selectedDispositionRow.discrepancy_notes || 'Terdapat parameter Tidak Sesuai (TS).'}
              </p>
            </div>

            {/* Disposition Form */}
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                  Keputusan Tindakan Disposisi Mutu
                </label>
                <select
                  value={dispositionType}
                  onChange={(e) => setDispositionType(e.target.value)}
                  className="w-full text-xs font-semibold rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20 cursor-pointer"
                >
                  <option value="REWORK">1. REWORK / KEMAS ULANG (Kirim ke Bagian Pengemasan untuk ganti kemasan/seal)</option>
                  <option value="REJECT_DESTROY">2. REJECT MUTLAK (Ajukan Berita Acara Pemusnahan Produk Cacat)</option>
                  <option value="SPECIAL_CONCESSION">3. SPECIAL CONCESSION (Rilis Bersyarat dengan Persetujuan Tertulis QA)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                  Catatan Tindakan Koreksi &amp; Pencegahan (CAPA / Keterangan Penanganan)
                </label>
                <textarea
                  rows="3"
                  value={dispositionNotes}
                  onChange={(e) => setDispositionNotes(e.target.value)}
                  placeholder="Contoh: Seluruh karton 1 lot diperiksa ulang. Produk dengan seal rusak dipisahkan untuk re-sealing di ruang kemas sekunder..."
                  className="w-full text-xs rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20"
                />
              </div>

              <div className="bg-slate-readonly p-3 rounded-2xl border border-border flex items-center justify-between text-xs">
                <span className="text-slate-muted font-medium">Pejabat yang Menandatangani:</span>
                <span className="font-bold text-slate-text">
                  {activeUser.name} ({activeUser.roleLabel} - {activeUser.badge})
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsDispositionModalOpen(false)}
                className="btn btn-soft btn-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveDisposition}
                className="btn btn-rose btn-sm"
              >
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>Simpan Berita Acara Disposisi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL DIALOG: KELOLA AKUN TIM & TAMBAH KARYAWAN BARU
         ==================================================================== */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-border p-6 lg:p-7 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-soft flex items-center justify-center text-indigo shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">manage_accounts</span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-text">Manajemen Tim Checklist &amp; Karyawan</h3>
                  <p className="text-xs text-slate-muted">PT. Roi Surya Prima Farma • Gudang Produk Jadi Kosmetik</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-readonly hover:bg-slate-200 flex items-center justify-center text-slate-muted transition"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Bagian 1: Daftar Karyawan Saat Ini */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-muted">
                  Daftar Anggota Tim Terdaftar ({users.length} Orang)
                </span>
                <span className="cluster-pill text-[11px] py-1 px-3">
                  <span className="cluster-dot" aria-hidden="true"></span>
                  Status: Siap Bertugas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {users.map(u => {
                  const isCurrent = u.id === activeUserId;
                  const roleBg = 
                    u.role === 'apj' ? 'bg-emerald-soft text-emerald-800 border-emerald-300' :
                    u.role === 'supervisor' ? 'bg-violet-soft text-violet-dark border-violet-300' :
                    'bg-indigo-soft text-indigo-dark border-indigo-300';

                  return (
                    <div 
                      key={u.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                        isCurrent 
                          ? 'border-indigo bg-indigo-soft/30 shadow-xs ring-1 ring-indigo/30' 
                          : 'border-border bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs border ${roleBg}`}>
                          {u.badge}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-text">{u.name}</span>
                            {isCurrent && (
                              <span className="badge st-selesai text-[9px] py-0.5 px-1.5">
                                AKTIF
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-muted font-medium">
                            {u.roleLabel} {u.sipa ? `• SIPA: ${u.sipa.slice(0, 15)}...` : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUserId(u.id);
                        }}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-xl transition ${
                          isCurrent
                            ? 'bg-indigo text-white cursor-default'
                            : 'btn btn-soft btn-xs'
                        }`}
                      >
                        {isCurrent ? 'Dipakai' : 'Pilih'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bagian 2: Formulir Tambah Karyawan Baru */}
            <div className="pt-2 border-t border-border flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-muted">
                  + Pendaftaran Karyawan Baru
                </span>
                <span className="text-[10px] text-slate-muted italic">
                  Otoritas: Supervisor / APJ
                </span>
              </div>

              {activeRole !== 'supervisor' && activeRole !== 'apj' ? (
                <div className="p-3.5 rounded-2xl bg-amber-soft/60 border border-amber-300 text-xs text-slate-text flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-amber text-[18px] shrink-0 mt-0.5">shield</span>
                  <div>
                    <strong className="block text-amber font-bold">Kewenangan Terbatas (Segregation of Duties)</strong>
                    <p className="text-[11px] text-slate-muted mt-0.5">
                      Pendaftaran karyawan baru hanya dapat disahkan oleh <strong>Supervisor (Harris)</strong> atau <strong>APJ (Fireli)</strong> sesuai SOP CPKB. Silakan ganti profil Anda ke Supervisor/APJ di atas jika ingin mendaftarkan personel baru.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddUser} className="bg-[#F8FAFC] p-4 rounded-2xl border border-border flex flex-col gap-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                        Nama Lengkap Karyawan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Dimas Setiawan atau apt. Nurulita, S.Farm."
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        required
                        className="w-full text-xs font-semibold rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                        Peran / Jabatan
                      </label>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value)}
                        className="w-full text-xs font-semibold rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20 cursor-pointer"
                      >
                        <option value="checker">Checker (Gudang)</option>
                        <option value="supervisor">Supervisor</option>
                        <option value="apj">APJ (Apoteker)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                        Kode Badge / NIK (Opsional)
                      </label>
                      <input
                        type="text"
                        placeholder={
                          newUserRole === 'checker' ? 'Otomatis: CHK-03' :
                          newUserRole === 'supervisor' ? 'Otomatis: SPV-02' : 'Otomatis: APJ-02'
                        }
                        value={newUserBadge}
                        onChange={(e) => setNewUserBadge(e.target.value)}
                        className="w-full text-xs font-semibold font-mono rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20"
                      />
                    </div>

                    {newUserRole === 'apj' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                          Nomor SIPA BPOM (Wajib untuk APJ)
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: 19950512/SIPA_32.73/2023/4015"
                          value={newUserSipa}
                          onChange={(e) => setNewUserSipa(e.target.value)}
                          className="w-full text-xs font-semibold font-mono rounded-xl border border-border p-2.5 bg-white text-slate-text focus:border-indigo focus:ring-2 focus:ring-indigo/20"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-muted">
                      Terdaftar oleh: <strong>{activeUser.name} ({activeUser.roleLabel})</strong>
                    </span>
                    <button
                      type="submit"
                      className="btn btn-emerald btn-sm"
                    >
                      <span className="material-symbols-outlined text-[16px]">person_add</span>
                      <span>Daftarkan Akun Karyawan</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="btn btn-soft btn-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL DIALOG: PIN AUTENTIKASI AKSES (Keamanan Operasional CPKB)
         ==================================================================== */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-border p-7 flex flex-col gap-5">
            {/* Header Modal PIN */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs ${
                  isAddUserPinRequired ? 'bg-amber-soft text-amber' :
                  (users.find(u => u.id === pendingSwitchUserId)?.role === 'apj' ? 'bg-emerald-soft text-emerald' :
                  users.find(u => u.id === pendingSwitchUserId)?.role === 'supervisor' ? 'bg-violet-soft text-violet' :
                  'bg-indigo-soft text-indigo')
                }`}>
                  <span className="material-symbols-outlined text-[22px]">
                    {isAddUserPinRequired ? 'group_add' : 'lock'}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-text">
                    {isAddUserPinRequired ? 'Konfirmasi Identitas' : 'Verifikasi Akses'}
                  </h3>
                  <p className="text-[11px] text-slate-muted mt-0.5">
                    {isAddUserPinRequired
                      ? `PIN ${activeUser.roleLabel} ${activeUser.name}`
                      : `Masuk sebagai: ${users.find(u => u.id === pendingSwitchUserId)?.name || ''}`
                    }
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setIsPinModalOpen(false); setPinInput(''); setPinError(''); setPinAttempts(0); }}
                className="w-8 h-8 rounded-xl bg-slate-readonly hover:bg-slate-200 flex items-center justify-center text-slate-muted transition"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* PIN Dot Display */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                {[0,1,2,3].map(i => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                      pinInput.length > i
                        ? pinError
                          ? 'bg-rose border-rose scale-110'
                          : 'bg-indigo border-indigo scale-110'
                        : 'bg-transparent border-slate-300'
                    }`}
                  />
                ))}
              </div>
              {pinError && (
                <p className="text-[11px] font-semibold text-rose text-center bg-rose-soft/70 px-3 py-1.5 rounded-xl border border-rose-200">
                  {pinError}
                </p>
              )}
              {!pinError && pinAttempts === 0 && (
                <p className="text-[11px] text-slate-muted font-medium">Masukkan PIN 4 digit Anda</p>
              )}
            </div>

            {/* PIN Pad Numpad */}
            {pinAttempts < 3 && (
              <div className="grid grid-cols-3 gap-2.5">
                {['1','2','3','4','5','6','7','8','9'].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handlePinKey(d)}
                    className="h-12 py-2.5 rounded-2xl bg-slate-readonly hover:bg-indigo-soft hover:text-indigo-dark active:scale-95 text-slate-text font-bold text-base border border-border transition-all shadow-2xs"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handlePinKey('0')}
                  className="col-start-2 h-12 py-2.5 rounded-2xl bg-slate-readonly hover:bg-indigo-soft hover:text-indigo-dark active:scale-95 text-slate-text font-bold text-base border border-border transition-all shadow-2xs"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handlePinBackspace}
                  className="h-12 py-2.5 rounded-2xl bg-slate-readonly hover:bg-rose-soft hover:text-rose active:scale-95 text-slate-muted border border-border transition-all shadow-2xs flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[20px]">backspace</span>
                </button>
              </div>
            )}

            {/* Fallback jika lock out */}
            {pinAttempts >= 3 && (
              <div className="text-center text-xs text-slate-muted">
                <p>Hubungi <strong>Supervisor Harris</strong> atau <strong>APJ Fireli</strong> untuk membuka kembali akses akun ini.</p>
                <button
                  type="button"
                  onClick={() => { setIsPinModalOpen(false); setPinInput(''); setPinError(''); setPinAttempts(0); }}
                  className="mt-3 btn btn-soft btn-sm"
                >
                  Tutup
                </button>
              </div>
            )}

            {/* Hint PIN demo */}
            <div className="bg-indigo-soft/60 border border-indigo-200 rounded-2xl p-2.5 text-center">
              <p className="text-[10px] text-indigo-dark font-semibold">💡 Mode Demo — PIN: Fendi 1234 · Lutfi 2345 · Harris 3456 · Fireli 4567</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
