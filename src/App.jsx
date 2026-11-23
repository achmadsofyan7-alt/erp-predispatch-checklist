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
    <div className="bg-[#F6F8FC] text-soft-text-main antialiased min-h-screen flex flex-col font-['Plus_Jakarta_Sans'] overflow-x-hidden">
      
      {/* ====================================================================
          TOP APP / ERP HEADER BAR
         ==================================================================== */}
      <header className="w-full bg-white/80 backdrop-blur-md sticky top-0 z-40 border-b border-[#EDF1F7] px-4 lg:px-8 py-3 flex items-center justify-between shadow-soft min-w-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-pastel-mint flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-pastel-mint-dark text-[26px]">precision_manufacturing</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-soft-text-main">PT. Roi Surya Prima Farma</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pastel-mint text-pastel-mint-dark">RSPF</span>
              {isSupabaseConfigured ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F8F0] text-pastel-mint-dark border border-[#C6EBD7]">
                  ● Supabase Terhubung
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF5E5] text-[#A66300] border border-[#FDE3B2]">
                  ○ Mode Standalone
                </span>
              )}
            </div>
            <p className="text-xs text-soft-text-muted font-medium">Sistem Verifikasi &amp; Staging Pengiriman Kosmetik</p>
          </div>
        </div>

        {/* Right Header Utilities: Jam Realtime & Role Switcher */}
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden md:flex items-center gap-2 bg-[#F6F8FC] px-3.5 py-2 rounded-2xl border border-soft-border">
            <span className="material-symbols-outlined text-soft-text-muted text-[18px]">schedule</span>
            <span className="text-xs font-semibold text-soft-text-main font-mono">17 Nov 2026 • 14:32:08 WIB</span>
          </div>

          <div className="flex items-center gap-3 bg-white pl-2.5 pr-4 py-1.5 rounded-2xl border border-soft-border shadow-sm">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              activeRole === 'apj' ? 'bg-pastel-mint text-pastel-mint-dark' :
              activeRole === 'supervisor' ? 'bg-pastel-lilac text-pastel-lilac-dark' :
              'bg-pastel-blue text-pastel-blue-dark'
            }`}>
              <span className="material-symbols-outlined text-[22px]">
                {activeRole === 'apj' ? 'verified' : activeRole === 'supervisor' ? 'shield_person' : 'person'}
              </span>
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[10px] text-soft-text-muted font-bold uppercase tracking-wider truncate">
                Profil Aktif ({activeUser.roleLabel})
              </span>
              {/* PIN-gated profile switcher — dropdown shows, but switch triggers PIN modal */}
              <select
                value={activeUserId}
                onChange={(e) => handleRequestSwitch(e.target.value)}
                className="bg-transparent text-xs font-bold text-soft-text-main border-none p-0 pr-4 focus:ring-0 cursor-pointer max-w-[180px] truncate"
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
        
        {/* SIDEBAR OPERASIONAL — fixed width, never shrinks */}
        <aside className="hidden xl:flex flex-col w-[280px] min-w-[280px] shrink-0 gap-5 self-start sticky top-[70px]">
          <div className="bg-white rounded-3xl p-5 shadow-soft border border-soft-border flex flex-col gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted px-3 mb-1">Modul Operasional</span>
            <nav className="flex flex-col gap-1.5">
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-pastel-mint text-pastel-mint-dark font-semibold transition-all">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-pastel-mint-dark">fact_check</span>
                </div>
                <span className="text-sm">Pre-Dispatch</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-soft-text-muted hover:bg-pastel-blue hover:text-pastel-blue-dark transition-all font-medium">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-text-muted">inventory_2</span>
                </div>
                <span className="text-sm">Antrean Batch</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-soft-text-muted hover:bg-pastel-peach hover:text-pastel-peach-dark transition-all font-medium">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-text-muted">scale</span>
                </div>
                <span className="text-sm">Timbangan</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-soft-text-muted hover:bg-pastel-rose hover:text-pastel-rose-dark transition-all font-medium">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-text-muted">rule_folder</span>
                </div>
                <span className="text-sm">Karantina</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-soft-text-muted hover:bg-pastel-lilac hover:text-pastel-lilac-dark transition-all font-medium">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-text-muted">verified</span>
                </div>
                <span className="text-sm">Validasi CoA Lab</span>
              </a>
              <a href="#" className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-soft-text-muted hover:bg-[#F3F4F6] hover:text-soft-text-main transition-all font-medium">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-text-muted">history_edu</span>
                </div>
                <span className="text-sm">Log Jejak Audit</span>
              </a>
            </nav>
          </div>

          {/* Terminal Card */}
          <div className="bg-pastel-blue rounded-3xl p-5 shadow-soft border border-[#DCEBF8] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shadow-sm text-pastel-blue-dark">
                <span className="material-symbols-outlined text-[20px]">warehouse</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-pastel-mint-dark shadow-xs">
                <span className="w-2 h-2 rounded-full bg-pastel-mint-dark"></span> ONLINE
              </span>
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold text-pastel-blue-dark tracking-wide">Terminal-04 Active</h4>
              <p className="text-xs text-soft-text-muted mt-0.5">Gudang Produk Jadi Kosmetik</p>
            </div>
          </div>

          {/* 4. Otoritas Validasi Bertugas (Dipindah ke Bawah Terminal-04 Active) */}
          <div className="bg-pastel-peach/60 border border-[#FBEAD4] rounded-3xl p-5 shadow-soft flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-pastel-peach-dark shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
                </div>
                <h3 className="text-sm font-bold text-soft-text-main">Otoritas Bertugas</h3>
              </div>
              <button
                type="button"
                onClick={handleRequestUserModal}
                className="text-[11px] font-bold text-pastel-peach-dark hover:bg-white/80 transition-all flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl shadow-xs border border-[#F8E2C4]"
                title="Kelola & Tambah Akun Karyawan (Butuh PIN)"
              >
                <span className="material-symbols-outlined text-[14px]">group_add</span>
                <span>Kelola Tim</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Supervisor */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-[#F8E2C4] shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-pastel-peach flex items-center justify-center text-pastel-peach-dark shrink-0">
                    <span className="material-symbols-outlined text-[16px]">verified_user</span>
                  </div>
                  <div className="truncate">
                    <h4 className="text-xs font-bold text-soft-text-main">
                      {users.find(u => u.role === 'supervisor')?.name || 'Harris'}
                    </h4>
                    <p className="text-[10px] text-soft-text-muted truncate">Supervisor Gudang ({users.find(u => u.role === 'supervisor')?.badge || 'SPV-01'})</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pastel-mint text-pastel-mint-dark shrink-0">ONLINE</span>
              </div>

              {/* APJ */}
              <div className="p-3 rounded-2xl bg-white border border-[#F8E2C4] shadow-xs flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-pastel-lilac flex items-center justify-center text-pastel-lilac-dark shrink-0">
                      <span className="material-symbols-outlined text-[16px]">medical_services</span>
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-bold text-soft-text-main truncate">
                        {users.find(u => u.role === 'apj')?.name || 'apt. Fireli, S.Farm.'}
                      </h4>
                      <p className="text-[9px] font-semibold text-pastel-lilac-dark uppercase tracking-wider">
                        APJ Penanggung Jawab ({users.find(u => u.role === 'apj')?.badge || 'APJ-01'})
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-pastel-peach-dark text-[18px] shrink-0">policy</span>
                </div>
                <div className="bg-pastel-peach/50 px-2.5 py-1.5 rounded-xl flex items-center justify-between text-[11px]">
                  <span className="text-[9px] text-soft-text-muted font-bold uppercase">SIPA BPOM:</span>
                  <span 
                    className="font-mono text-[9px] font-semibold text-soft-text-main truncate ml-1" 
                    title={users.find(u => u.role === 'apj')?.sipa || '19920815/SIPA_32.73/2022/3012'}
                  >
                    {users.find(u => u.role === 'apj')?.sipa?.slice(0, 16) || '19920815/SIPA...'}...
                  </span>
                </div>
              </div>

              {/* Checkers Badge List */}
              <div className="p-3 rounded-2xl bg-white border border-[#F8E2C4] shadow-xs flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-soft-text-muted uppercase">
                  <span>Petugas Checker ({users.filter(u => u.role === 'checker').length})</span>
                  <span className="text-pastel-blue-dark">Staging Bay</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {users.filter(u => u.role === 'checker').map(chk => (
                    <span 
                      key={chk.id} 
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                        activeUserId === chk.id 
                          ? 'bg-pastel-blue text-pastel-blue-dark border-[#C5DFF4] font-bold ring-1 ring-pastel-blue-dark/20' 
                          : 'bg-[#F6F8FC] text-soft-text-main border-soft-border'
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
              3. RINGKASAN DISPATCH HARI INI (Dipindah ke Paling Atas - Full Width)
             ==================================================================== */}
          <section className="bg-pastel-lilac/60 border border-[#E7DEFA] rounded-3xl p-6 shadow-soft flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-[#E7DEFA]/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shadow-xs text-pastel-lilac-dark">
                  <span className="material-symbols-outlined text-[20px]">query_stats</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-soft-text-main">Ringkasan Dispatch Hari Ini</h3>
                  <span className="text-xs text-soft-text-muted">17 NOV 2026 • Realtime Sync Gudang Kosmetik</span>
                </div>
              </div>

              {/* Progress Bar Kesiapan Armada */}
              <div className="flex items-center gap-3 bg-white/80 px-4 py-2 rounded-2xl border border-[#E7DEFA] shadow-xs">
                <span className="text-xs font-bold text-soft-text-main">Kesiapan Armada:</span>
                <span className="font-mono font-bold text-xs text-pastel-mint-dark">{readinessPercent}% ({countApproved}/{countTotal} Baris)</span>
                <div className="w-28 sm:w-36 h-2.5 rounded-full bg-[#EFEFF5] overflow-hidden p-0.5">
                  <div className="h-full rounded-full bg-pastel-mint-dark transition-all" style={{ width: `${readinessPercent}%` }}></div>
                </div>
              </div>
            </div>

            {/* Grid Metric Badges: 5 Tiles across full width */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
              <div className="bg-white p-3.5 rounded-2xl border border-soft-border shadow-xs flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-pastel-blue flex items-center justify-center text-pastel-blue-dark">
                  <span className="material-symbols-outlined text-[18px]">inventory</span>
                </div>
                <div className="mt-3">
                  <span className="text-xs text-soft-text-muted block font-medium">Total Diperiksa</span>
                  <span className="text-lg font-bold text-soft-text-main font-mono">{countTotal} Baris</span>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-soft-border shadow-xs flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-pastel-lilac flex items-center justify-center text-pastel-lilac-dark">
                  <span className="material-symbols-outlined text-[18px]">hourglass_top</span>
                </div>
                <div className="mt-3">
                  <span className="text-xs text-soft-text-muted block font-medium">Menunggu SPV</span>
                  <span className="text-lg font-bold text-pastel-lilac-dark font-mono">{countWaitingSpv} Baris</span>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-soft-border shadow-xs flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-pastel-blue flex items-center justify-center text-pastel-blue-dark">
                  <span className="material-symbols-outlined text-[18px]">approval</span>
                </div>
                <div className="mt-3">
                  <span className="text-xs text-soft-text-muted block font-medium">Menunggu APJ</span>
                  <span className="text-lg font-bold text-pastel-blue-dark font-mono">{countWaitingApj} Baris</span>
                </div>
              </div>

              <div className="bg-pastel-mint p-3.5 rounded-2xl border border-[#D5EBDC] shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-pastel-mint-dark">
                    <span className="material-symbols-outlined text-[18px]">verified</span>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white text-pastel-mint-dark">SIAP KIRIM</span>
                </div>
                <div className="mt-2">
                  <span className="text-lg font-extrabold text-pastel-mint-dark font-mono">{countApproved} Baris</span>
                  <p className="text-[10px] text-pastel-mint-dark/80 font-medium">Tervalidasi APJ</p>
                </div>
              </div>

              <div className="bg-pastel-rose p-3.5 rounded-2xl border border-[#FCD5D9] shadow-xs flex flex-col justify-between">
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-pastel-rose-dark">
                  <span className="material-symbols-outlined text-[18px]">report_problem</span>
                </div>
                <div className="mt-2">
                  <span className="text-xs text-pastel-rose-dark block font-bold">Deviasi (TS)</span>
                  <span className="text-lg font-bold text-pastel-rose-dark font-mono">{countRejected} Baris</span>
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================================
              1 & 2. CHECKLIST VERIFIKASI STATUS PRODUK JADI SEBELUM PENGIRIMAN
             ==================================================================== */}
          <section className="bg-pastel-blue/60 border border-[#DDEAF6] rounded-3xl p-6 lg:p-7 shadow-soft">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-sm text-pastel-blue-dark shrink-0">
                  <span className="material-symbols-outlined text-[30px]">verified_user</span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-xl lg:text-2xl font-extrabold text-soft-text-main tracking-tight">
                      Checklist Verifikasi Status Produk Jadi Sebelum Pengiriman
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-pastel-mint text-pastel-mint-dark shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-pastel-mint-dark animate-pulse"></span>
                      OPEN - AKTIF
                    </span>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4 flex-wrap text-xs text-soft-text-muted font-medium mt-2">
                    <span className="bg-white/80 px-2.5 py-1 rounded-xl text-soft-text-main border border-[#E3EDF7]">
                      No. Dok: <strong className="text-pastel-blue-dark font-mono">LOG-KSM-20261117-001</strong>
                    </span>
                    <span className="bg-white/80 px-2.5 py-1 rounded-xl text-soft-text-main border border-[#E3EDF7]">
                      SOP Ref: <strong className="font-mono text-soft-text-main">003.00/0002/GDG/K</strong>
                    </span>
                    <span className="bg-white/80 px-2.5 py-1 rounded-xl text-soft-text-main border border-[#E3EDF7]">
                      Tanggal: <strong>17 Nov 2026 (Shift 1)</strong>
                    </span>
                    <span className="bg-white/80 px-2.5 py-1 rounded-xl text-soft-text-main border border-[#E3EDF7]">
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-white/90 text-soft-text-main font-semibold text-xs transition-all shadow-sm border border-[#DDEAF6]"
                >
                  <div className="w-6 h-6 rounded-lg bg-pastel-blue flex items-center justify-center text-pastel-blue-dark">
                    <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                  </div>
                  <span>Ekspor Berita Acara</span>
                </button>
                <button
                  type="button"
                  onClick={() => alert('Label Staging Gudang Siap Dicetak ke Printer Zebra Barcode.')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-white/90 text-soft-text-main font-semibold text-xs transition-all shadow-sm border border-[#DDEAF6]"
                >
                  <div className="w-6 h-6 rounded-lg bg-pastel-blue flex items-center justify-center text-pastel-blue-dark">
                    <span className="material-symbols-outlined text-[16px]">print</span>
                  </div>
                  <span>Cetak Label Staging</span>
                </button>
              </div>
            </div>
          </section>

          {/* ====================================================================
              5. FORM INPUT VERIFIKASI FISIK (Full Width - Lebar Sama dengan Tabel)
             ==================================================================== */}
          <section className="w-full bg-pastel-mint/50 border border-[#D5EBDC] rounded-3xl p-6 lg:p-7 shadow-soft flex flex-col justify-between">
            <form onSubmit={handleAddRow} className="flex flex-col gap-5">
              <div className="flex items-center justify-between bg-white/80 backdrop-blur-sm p-3.5 rounded-2xl border border-[#D6EADA] shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-pastel-mint flex items-center justify-center text-pastel-mint-dark shadow-xs">
                    <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-soft-text-main">Form Input Verifikasi Fisik</h2>
                    <p className="text-xs text-soft-text-muted font-medium">
                      Petugas Checker: <strong className="text-soft-text-main">{activeUser.name} ({activeUser.badge})</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handlePassAllChecks}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pastel-mint text-pastel-mint-dark text-xs font-bold border border-[#C5E8CF] hover:bg-white transition"
                  title="Jalan pintas: Setujui semua jika fisik produk sempurna"
                >
                  <span className="material-symbols-outlined text-[16px]">done_all</span>
                  <span>Tandai Semua Sesuai</span>
                </button>
              </div>

              {/* 4 Kolom Field Input Sejajar Horisontal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3.5">
                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-soft-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">Pilih Nama Produk</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full text-sm font-semibold text-soft-text-main border-none p-0 focus:ring-0 bg-transparent cursor-pointer"
                  >
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.product_name} ({p.packaging_type || 'Kemasan'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-soft-border shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">Nomor Bets</label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pastel-mint text-pastel-mint-dark">WAJIB</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Contoh: FC-2026-11B"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    className="w-full text-sm font-bold font-mono text-soft-text-main border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-soft-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">No. Analisa QC (CoA)</label>
                  <input
                    type="text"
                    placeholder="Contoh: QC/KSM/26/1105"
                    value={qcAnalysisNumber}
                    onChange={(e) => setQcAnalysisNumber(e.target.value)}
                    className="w-full text-sm font-semibold font-mono text-soft-text-main border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>

                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-soft-border shadow-xs">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">Tanggal Lulus QA Rilis</label>
                  <input
                    type="date"
                    value={qaReleaseDate}
                    onChange={(e) => setQaReleaseDate(e.target.value)}
                    className="w-full text-sm font-semibold font-mono text-soft-text-main border-none p-0 focus:ring-0 bg-transparent"
                  />
                </div>
              </div>

              {/* 8 Parameter Fisik (4 Kolom Rapi) */}
              <div className="flex flex-col gap-2 mt-1">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-soft-text-main">8 Matriks Parameter Verifikasi CPKB</span>
                  <span className="text-[11px] text-pastel-mint-dark font-semibold bg-white/70 px-2 py-0.5 rounded-full border border-[#D5EBDC]">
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
                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-white border border-soft-border shadow-xs">
                      <div className="flex flex-col pr-1">
                        <span className="text-xs font-bold text-soft-text-main leading-snug">{item.title}</span>
                        <span className="text-[10px] text-soft-text-muted">{item.sub}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCheckToggle(idx, true)}
                          className={`h-8 px-2.5 rounded-xl font-mono text-xs font-bold inline-flex items-center gap-0.5 transition ${
                            checks[idx] === true
                              ? 'bg-pastel-mint text-pastel-mint-dark border border-[#C5E8CF] shadow-xs'
                              : 'bg-[#F6F8FC] text-soft-text-muted hover:bg-pastel-mint hover:text-pastel-mint-dark'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]">check</span>S
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCheckToggle(idx, false)}
                          className={`h-8 px-2 rounded-xl font-mono text-xs font-bold inline-flex items-center gap-0.5 transition ${
                            checks[idx] === false
                              ? 'bg-pastel-rose-dark text-white shadow-xs'
                              : 'bg-[#F6F8FC] text-soft-text-muted hover:bg-pastel-rose hover:text-pastel-rose-dark'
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
                <div className="flex flex-col gap-1.5 bg-pastel-rose p-3.5 rounded-2xl border border-[#FCD5D9]">
                  <span className="text-xs font-bold text-pastel-rose-dark flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">warning</span>
                    Catatan Temuan Ketidaksesuaian (Wajib Diisi):
                  </span>
                  <textarea
                    rows="2"
                    value={discrepancyNotes}
                    onChange={(e) => setDiscrepancyNotes(e.target.value)}
                    placeholder="Jelaskan detail parameter yang tidak sesuai (misal: kemasan bocor, nomor bets pudar)..."
                    className="w-full text-xs rounded-xl border border-[#FCD5D9] p-2.5 bg-white text-soft-text-main focus:ring-0"
                  />
                </div>
              )}

              {/* Tombol Simpan */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full h-12 bg-pastel-mint-dark hover:bg-[#286446] text-white font-bold text-sm rounded-2xl shadow-soft transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">draw</span>
                  <span>Simpan Baris &amp; Kirim ke SPV (Paraf Otomatis Checker)</span>
                </button>
              </div>
            </form>
          </section>

          {/* ====================================================================
              BENTO 4: TABEL LEMBAR VERIFIKASI (Full Width Card)
             ==================================================================== */}
          <section className="w-full bg-white rounded-3xl shadow-soft border border-soft-border p-6 lg:p-7 flex flex-col gap-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
              <div>
                <h3 className="text-lg font-bold text-soft-text-main">
                  Lembar Kerja Verifikasi Fisik Produk Jadi Sebelum Pengiriman
                </h3>
                <p className="text-xs text-soft-text-muted mt-0.5">
                  SOP: 003.00/0002/GDG/K • Formulir Resmi Kontrol Mutu Distribusi Kosmetik
                </p>
              </div>

              {/* Filter Pills & Search */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="inline-flex p-1 rounded-2xl bg-[#F6F8FC] border border-soft-border">
                  {[
                    { id: 'ALL', label: `Semua (${countTotal})` },
                    { id: 'WAITING_SPV', label: `Menunggu SPV (${countWaitingSpv})` },
                    { id: 'WAITING_APJ', label: `Menunggu APJ (${countWaitingApj})` },
                    { id: 'RELEASED', label: `Rilis (${countApproved})` },
                    { id: 'REJECTED', label: `Karantina (${countRejected})` }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterStatus(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        filterStatus === f.id
                          ? 'bg-white text-soft-text-main font-bold shadow-xs'
                          : 'text-soft-text-muted hover:text-soft-text-main'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari Bets / Produk / QC..."
                    className="h-10 pl-9 pr-4 rounded-2xl bg-[#F6F8FC] border border-soft-border text-xs text-soft-text-main placeholder-soft-text-muted focus:ring-0 w-48 sm:w-56"
                  />
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-soft-text-muted">search</span>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[1050px]">
                <thead>
                  <tr className="bg-[#F8FAFD] text-soft-text-muted uppercase text-[11px] font-bold tracking-wider rounded-2xl border-y border-soft-border">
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
                <tbody className="divide-y divide-[#F1F4F9]">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        row.row_status === 'APJ_APPROVED'
                          ? 'hover:bg-pastel-mint/30'
                          : row.row_status === 'REJECTED'
                          ? 'bg-pastel-rose/40 hover:bg-pastel-rose/60'
                          : row.row_status === 'SPV_VERIFIED'
                          ? 'hover:bg-pastel-blue/30'
                          : 'hover:bg-[#F9FBFE]'
                      }`}
                    >
                      <td className="py-4 px-3.5 font-mono text-soft-text-muted text-center whitespace-nowrap">
                        {String(row.row_number).padStart(2, '0')}
                      </td>
                      <td className="py-4 px-3.5 font-mono text-soft-text-main whitespace-nowrap">{row.time}</td>
                      <td className="py-4 px-3.5">
                        <div className="flex flex-col">
                          <span className="font-bold text-soft-text-main leading-snug">{row.product_name}</span>
                          <span className="text-[11px] text-soft-text-muted">{row.sku}</span>
                          {row.discrepancy_notes && (
                            <span className="text-[10px] text-pastel-rose-dark font-semibold mt-0.5">
                              ⚠️ {row.discrepancy_notes}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-3.5 font-mono font-bold text-soft-text-main whitespace-nowrap">{row.batch_number}</td>
                      <td className="py-4 px-3.5 font-mono text-soft-text-muted whitespace-nowrap">{row.qc_analysis_number}</td>
                      <td className="py-4 px-3.5 font-mono text-soft-text-muted whitespace-nowrap">{row.qa_release_date}</td>

                      {/* 8 Checkpoint Fisik Pills */}
                      <td className="py-4 px-3.5">
                        <div className="flex items-center justify-center gap-1.5 shrink-0">
                          {row.checks.map((isOk, cIdx) => (
                            <span
                              key={cIdx}
                              title={`Poin ${cIdx + 1}: ${isOk ? 'Sesuai (S)' : 'Tidak Sesuai (TS)'}`}
                              className={`w-5 h-5 rounded-full font-mono text-[10px] flex items-center justify-center font-bold shrink-0 ${
                                isOk
                                  ? 'bg-pastel-mint text-pastel-mint-dark'
                                  : 'bg-pastel-rose-dark text-white ring-2 ring-pastel-rose-dark/30'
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
                          <span className="font-semibold text-soft-text-main">{row.checker_name}</span>
                          <span className="font-mono text-[10px] text-soft-text-muted">{row.checker_time}</span>
                        </div>
                      </td>

                      {/* Paraf SPV */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.spv_name ? (
                          <div className="flex flex-col">
                            <span className="font-semibold text-soft-text-main">{row.spv_name}</span>
                            <span className="font-mono text-[10px] text-soft-text-muted">{row.spv_time}</span>
                          </div>
                        ) : activeRole === 'supervisor' && row.row_status === 'SUBMITTED' ? (
                          <button
                            type="button"
                            onClick={() => handleSpvApprove(row.id)}
                            className="h-8 px-3 rounded-xl bg-pastel-lilac-dark text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs hover:bg-[#58467A] transition whitespace-nowrap"
                          >
                            <span className="material-symbols-outlined text-[15px]">done_all</span>
                            <span>Paraf SPV</span>
                          </button>
                        ) : (
                          <span className="text-soft-text-muted text-[11px] italic">Menunggu SPV</span>
                        )}
                      </td>

                      {/* Paraf APJ */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.apj_name ? (
                          <div className="bg-pastel-mint px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border border-[#D5EBDC]">
                            <span className="material-symbols-outlined text-pastel-mint-dark text-[16px]">verified</span>
                            <div className="flex flex-col leading-tight">
                              <span className="text-[10px] font-bold text-pastel-mint-dark">APPROVED APJ</span>
                              <span className="font-mono text-[9px] text-pastel-mint-dark">{row.apj_name} ({row.apj_time})</span>
                            </div>
                          </div>
                        ) : row.row_status === 'REJECTED' ? (
                          <div className="flex flex-col gap-1 items-start">
                            <span className="text-pastel-rose-dark font-bold text-[11px] inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">lock</span>
                              DITAHAN (MUTU)
                            </span>
                            {/* Tombol Disposisi untuk SPV & APJ */}
                            {(activeRole === 'supervisor' || activeRole === 'apj') && !row.disposition_action && (
                              <button
                                type="button"
                                onClick={() => handleOpenDisposition(row)}
                                className="h-7 px-2.5 rounded-lg bg-pastel-rose-dark text-white font-semibold text-[10px] inline-flex items-center gap-1 shadow-xs hover:bg-[#972D3E] transition whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-[13px]">gavel</span>
                                <span>Disposisi Mutu</span>
                              </button>
                            )}
                            {row.disposition_action && (
                              <span className="text-[10px] text-soft-text-muted font-medium">
                                Oleh: {row.disposition_by?.split(' ')[0] || 'QA'}
                              </span>
                            )}
                          </div>
                        ) : activeRole === 'apj' && row.row_status === 'SPV_VERIFIED' ? (
                          <button
                            type="button"
                            onClick={() => handleApjApprove(row.id)}
                            className="h-8 px-3 rounded-xl bg-pastel-blue-dark text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs hover:bg-[#205185] transition whitespace-nowrap"
                          >
                            <span className="material-symbols-outlined text-[15px]">draw</span>
                            <span>Setujui APJ</span>
                          </button>
                        ) : (
                          <span className="text-soft-text-muted text-[11px] italic">
                            {row.row_status === 'SUBMITTED' ? 'Menunggu SPV' : 'Menunggu APJ'}
                          </span>
                        )}
                      </td>

                      {/* Badge Status Baris */}
                      <td className="py-4 px-3.5 whitespace-nowrap">
                        {row.row_status === 'APJ_APPROVED' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-pastel-mint text-pastel-mint-dark inline-block">
                            SIAP RILIS
                          </span>
                        )}
                        {row.row_status === 'SPV_VERIFIED' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-pastel-blue text-pastel-blue-dark inline-block">
                            MENUNGGU APJ
                          </span>
                        )}
                        {row.row_status === 'SUBMITTED' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-pastel-lilac text-pastel-lilac-dark inline-block">
                            MENUNGGU SPV
                          </span>
                        )}
                        {row.row_status === 'REJECTED' && (
                          <div className="flex flex-col items-start gap-1">
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-pastel-rose text-pastel-rose-dark border border-[#FCD5D9] inline-block">
                              KARANTINA
                            </span>
                            {row.disposition_action && (
                              <span className="text-[10px] font-bold text-pastel-rose-dark bg-white px-2 py-0.5 rounded-md border border-[#FCD5D9] shadow-2xs">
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

            <div className="flex items-center justify-between pt-2 border-t border-soft-border text-soft-text-muted text-xs flex-wrap gap-2">
              <span className="font-medium">Menampilkan {filteredRows.length} dari {countTotal} Total Baris Verifikasi Bets Hari Ini</span>
            </div>
          </section>

          {/* ====================================================================
              BENTO 5: AUDIT TRAIL & LOG AKTIVITAS (Real-Time WIB)
             ==================================================================== */}
          <section className="w-full bg-white rounded-3xl shadow-soft border border-soft-border p-6 lg:p-7 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pastel-blue flex items-center justify-center text-pastel-blue-dark shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">history</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-soft-text-main">Log Aktivitas &amp; Jejak Audit Kepatuhan CPKB (Real-Time WIB)</h3>
                  <p className="text-xs text-soft-text-muted">Integritas data kepatuhan BPOM teregistrasi otomatis</p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-pastel-mint text-pastel-mint-dark">
                <span className="w-2 h-2 rounded-full bg-pastel-mint-dark"></span>
                <span>Audit Trail Encrypted</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 mt-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className={`flex items-start gap-3.5 p-3 rounded-2xl transition border ${
                    log.theme === 'rose'
                      ? 'bg-pastel-rose/50 border-[#FCD5D9]'
                      : log.theme === 'peach'
                      ? 'bg-pastel-peach/40 border-[#FBEAD4]'
                      : log.theme === 'mint'
                      ? 'bg-pastel-mint/50 border-[#D5EBDC]'
                      : 'bg-pastel-blue/40 border-[#E0EEFA]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-soft-text-main shadow-xs shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[16px]">
                      {log.theme === 'rose' ? 'warning' : log.theme === 'mint' ? 'verified' : 'edit_note'}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-1 text-xs">
                    <div className="text-soft-text-main">
                      <span className="font-mono font-bold text-soft-text-main">{log.time}</span> • <span className="font-bold">{log.user}</span> {log.action}
                    </div>
                    <span className="text-[11px] font-medium text-soft-text-main shrink-0 bg-white/70 px-2 py-0.5 rounded-lg border border-soft-border">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-card-lift border border-[#FCD5D9] p-6 lg:p-7 flex flex-col gap-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-soft-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pastel-rose flex items-center justify-center text-pastel-rose-dark shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">gavel</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-soft-text-main">Disposisi Mutu Produk Karantina</h3>
                  <p className="text-xs text-soft-text-muted">Prosedur Investigasi Deviasi Sesuai CPKB / BPOM</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDispositionModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] flex items-center justify-center text-soft-text-muted transition"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Product & Deviation Info */}
            <div className="bg-pastel-rose/50 p-3.5 rounded-2xl border border-[#FCD5D9] flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between font-bold text-soft-text-main">
                <span>{selectedDispositionRow.product_name}</span>
                <span className="font-mono text-pastel-rose-dark">Bets: {selectedDispositionRow.batch_number}</span>
              </div>
              <p className="text-[11px] text-pastel-rose-dark font-medium">
                <strong>Temuan Deviasi:</strong> {selectedDispositionRow.discrepancy_notes || 'Terdapat parameter Tidak Sesuai (TS).'}
              </p>
            </div>

            {/* Disposition Form */}
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
                  Keputusan Tindakan Disposisi Mutu
                </label>
                <select
                  value={dispositionType}
                  onChange={(e) => setDispositionType(e.target.value)}
                  className="w-full text-xs font-semibold rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0 cursor-pointer"
                >
                  <option value="REWORK">1. REWORK / KEMAS ULANG (Kirim ke Bagian Pengemasan untuk ganti kemasan/seal)</option>
                  <option value="REJECT_DESTROY">2. REJECT MUTLAK (Ajukan Berita Acara Pemusnahan Produk Cacat)</option>
                  <option value="SPECIAL_CONCESSION">3. SPECIAL CONCESSION (Rilis Bersyarat dengan Persetujuan Tertulis QA)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
                  Catatan Tindakan Koreksi & Pencegahan (CAPA / Keterangan Penanganan)
                </label>
                <textarea
                  rows="3"
                  value={dispositionNotes}
                  onChange={(e) => setDispositionNotes(e.target.value)}
                  placeholder="Contoh: Seluruh karton 1 lot diperiksa ulang. Produk dengan seal rusak dipisahkan untuk re-sealing di ruang kemas sekunder..."
                  className="w-full text-xs rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0"
                />
              </div>

              <div className="bg-[#F6F8FC] p-3 rounded-2xl border border-soft-border flex items-center justify-between text-xs">
                <span className="text-soft-text-muted font-medium">Pejabat yang Menandatangani:</span>
                <span className="font-bold text-soft-text-main">
                  {activeUser.name} ({activeUser.roleLabel} - {activeUser.badge})
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDispositionModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] text-soft-text-muted font-semibold text-xs transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveDisposition}
                className="px-5 py-2 rounded-xl bg-pastel-rose-dark hover:bg-[#972D3E] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-card-lift border border-[#E7DEFA] p-6 lg:p-7 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-soft-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pastel-peach flex items-center justify-center text-pastel-peach-dark shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">manage_accounts</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-soft-text-main">Manajemen Tim Checklist &amp; Karyawan</h3>
                  <p className="text-xs text-soft-text-muted">PT. Roi Surya Prima Farma • Gudang Produk Jadi Kosmetik</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] flex items-center justify-center text-soft-text-muted transition"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Bagian 1: Daftar Karyawan Saat Ini */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-soft-text-muted">
                  Daftar Anggota Tim Terdaftar ({users.length} Orang)
                </span>
                <span className="text-[11px] font-semibold text-pastel-mint-dark bg-pastel-mint px-2.5 py-0.5 rounded-full">
                  Status: Siap Bertugas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {users.map(u => {
                  const isCurrent = u.id === activeUserId;
                  const roleBg = 
                    u.role === 'apj' ? 'bg-pastel-mint/40 border-[#CBEAD7] text-pastel-mint-dark' :
                    u.role === 'supervisor' ? 'bg-pastel-lilac/40 border-[#E5DBFA] text-pastel-lilac-dark' :
                    'bg-pastel-blue/40 border-[#D2E7F8] text-pastel-blue-dark';

                  return (
                    <div 
                      key={u.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                        isCurrent 
                          ? 'border-pastel-mint-dark/50 bg-[#F4FAF6] shadow-xs ring-1 ring-pastel-mint-dark/30' 
                          : 'border-soft-border bg-[#FBFBFE] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${roleBg}`}>
                          {u.badge}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-soft-text-main">{u.name}</span>
                            {isCurrent && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-pastel-mint text-pastel-mint-dark">
                                AKTIF
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-soft-text-muted font-medium">
                            {u.roleLabel} {u.sipa ? `• SIPA: ${u.sipa.slice(0, 15)}...` : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUserId(u.id);
                        }}
                        className={`text-[10px] font-bold px-2 py-1 rounded-xl transition ${
                          isCurrent
                            ? 'bg-pastel-mint-dark text-white cursor-default'
                            : 'bg-white text-soft-text-main border border-soft-border hover:bg-pastel-blue hover:text-pastel-blue-dark'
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
            <div className="pt-2 border-t border-soft-border flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-soft-text-muted">
                  + Pendaftaran Karyawan Baru
                </span>
                <span className="text-[10px] text-soft-text-muted italic">
                  Otoritas: Supervisor / APJ
                </span>
              </div>

              {activeRole !== 'supervisor' && activeRole !== 'apj' ? (
                <div className="p-3.5 rounded-2xl bg-pastel-peach/50 border border-[#FBEAD4] text-xs text-soft-text-main flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-pastel-peach-dark text-[18px] shrink-0 mt-0.5">shield</span>
                  <div>
                    <strong className="block text-pastel-peach-dark font-bold">Kewenangan Terbatas (Segregation of Duties)</strong>
                    <p className="text-[11px] text-soft-text-muted mt-0.5">
                      Pendaftaran karyawan baru hanya dapat disahkan oleh <strong>Supervisor (Harris)</strong> atau <strong>APJ (Fireli)</strong> sesuai SOP CPKB. Silakan ganti profil Anda ke Supervisor/APJ di atas jika ingin mendaftarkan personel baru.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddUser} className="bg-[#F8FAFD] p-4 rounded-2xl border border-soft-border flex flex-col gap-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
                        Nama Lengkap Karyawan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Dimas Setiawan atau apt. Nurulita, S.Farm."
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        required
                        className="w-full text-xs font-semibold rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
                        Peran / Jabatan
                      </label>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value)}
                        className="w-full text-xs font-semibold rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0 cursor-pointer"
                      >
                        <option value="checker">Checker (Gudang)</option>
                        <option value="supervisor">Supervisor</option>
                        <option value="apj">APJ (Apoteker)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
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
                        className="w-full text-xs font-semibold font-mono rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0"
                      />
                    </div>

                    {newUserRole === 'apj' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-soft-text-muted">
                          Nomor SIPA BPOM (Wajib untuk APJ)
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: 19950512/SIPA_32.73/2023/4015"
                          value={newUserSipa}
                          onChange={(e) => setNewUserSipa(e.target.value)}
                          className="w-full text-xs font-semibold font-mono rounded-xl border border-soft-border p-2.5 bg-white text-soft-text-main focus:ring-0"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-soft-text-muted">
                      Terdaftar oleh: <strong>{activeUser.name} ({activeUser.roleLabel})</strong>
                    </span>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-pastel-mint-dark hover:bg-[#286446] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">person_add</span>
                      <span>Daftarkan Akun Karyawan</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end pt-2 border-t border-soft-border">
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] text-soft-text-main font-semibold text-xs transition"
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-card-lift border border-soft-border p-7 flex flex-col gap-5">
            {/* Header Modal PIN */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs ${
                  isAddUserPinRequired ? 'bg-pastel-peach text-pastel-peach-dark' :
                  (users.find(u => u.id === pendingSwitchUserId)?.role === 'apj' ? 'bg-pastel-mint text-pastel-mint-dark' :
                  users.find(u => u.id === pendingSwitchUserId)?.role === 'supervisor' ? 'bg-pastel-lilac text-pastel-lilac-dark' :
                  'bg-pastel-blue text-pastel-blue-dark')
                }`}>
                  <span className="material-symbols-outlined text-[22px]">
                    {isAddUserPinRequired ? 'group_add' : 'lock'}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-soft-text-main">
                    {isAddUserPinRequired ? 'Konfirmasi Identitas' : 'Verifikasi Akses'}
                  </h3>
                  <p className="text-[11px] text-soft-text-muted mt-0.5">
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
                className="w-8 h-8 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] flex items-center justify-center text-soft-text-muted transition"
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
                          ? 'bg-pastel-rose-dark border-pastel-rose-dark scale-110'
                          : 'bg-pastel-mint-dark border-pastel-mint-dark scale-110'
                        : 'bg-transparent border-soft-border'
                    }`}
                  />
                ))}
              </div>
              {pinError && (
                <p className="text-[11px] font-semibold text-pastel-rose-dark text-center bg-pastel-rose/50 px-3 py-1.5 rounded-xl border border-[#FCD5D9]">
                  {pinError}
                </p>
              )}
              {!pinError && pinAttempts === 0 && (
                <p className="text-[11px] text-soft-text-muted">Masukkan PIN 4 digit Anda</p>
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
                    className="h-13 py-3 rounded-2xl bg-[#F6F8FC] hover:bg-pastel-blue active:scale-95 text-soft-text-main font-bold text-base border border-soft-border transition-all shadow-xs"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handlePinKey('0')}
                  className="col-start-2 h-13 py-3 rounded-2xl bg-[#F6F8FC] hover:bg-pastel-blue active:scale-95 text-soft-text-main font-bold text-base border border-soft-border transition-all shadow-xs"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handlePinBackspace}
                  className="h-13 py-3 rounded-2xl bg-[#F6F8FC] hover:bg-pastel-rose/50 active:scale-95 text-soft-text-muted border border-soft-border transition-all shadow-xs flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[20px]">backspace</span>
                </button>
              </div>
            )}

            {/* Fallback jika lock out */}
            {pinAttempts >= 3 && (
              <div className="text-center text-xs text-soft-text-muted">
                <p>Hubungi <strong>Supervisor Harris</strong> atau <strong>APJ Fireli</strong> untuk membuka kembali akses akun ini.</p>
                <button
                  type="button"
                  onClick={() => { setIsPinModalOpen(false); setPinInput(''); setPinError(''); setPinAttempts(0); }}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#F6F8FC] hover:bg-[#EEF2F6] text-soft-text-main font-semibold text-xs transition border border-soft-border"
                >
                  Tutup
                </button>
              </div>
            )}

            {/* Hint PIN (hanya tampil di development — hapus saat produksi) */}
            <div className="bg-pastel-peach/30 border border-[#FBEAD4] rounded-2xl p-2.5 text-center">
              <p className="text-[10px] text-pastel-peach-dark font-semibold">💡 Mode Demo — PIN: Fendi 1234 · Lutfi 2345 · Harris 3456 · Fireli 4567</p>
            </div>
          </div>
        </div>
      )}
  );
}
