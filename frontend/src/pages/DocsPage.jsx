import React, { useState } from 'react';
import { 
  BookOpen, 
  Layers, 
  Binary, 
  Lock, 
  Terminal, 
  Shield, 
  FileCheck2, 
  ArrowRight, 
  Key, 
  AlertCircle, 
  CheckCircle2, 
  Code2, 
  Cpu, 
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';

export default function DocsPage() {
  const [activeTab, setActiveTab] = useState('architecture');
  const [copiedCode, setCopiedCode] = useState(null);

  const navSections = [
    { id: 'architecture', title: 'System Architecture', icon: Layers, badge: 'Overview' },
    { id: 'steganography', title: 'LSB Steganography', icon: Binary, badge: 'Core' },
    { id: 'encryption', title: 'AES-GCM & Scrypt', icon: Lock, badge: 'Crypto' },
    { id: 'api', title: 'REST API Reference', icon: Terminal, badge: 'Endpoints' },
    { id: 'security', title: 'Security Controls', icon: Shield, badge: 'Hardening' },
    { id: 'testing', title: 'Testing & Verification', icon: FileCheck2, badge: '95 Tests' },
  ];

  const handleCopyCode = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 py-4 text-left">
      {/* Documentation Header */}
      <div className="space-y-2 border-b border-[#3D5228] pb-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#192B19] border border-[#3D5228] text-[10px] sm:text-xs font-mono text-[#D7D8C9] max-w-full">
          <BookOpen className="w-3.5 h-3.5 text-[#D4A83F] shrink-0" />
          <span className="truncate">Interactive Technical Manual</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F5F3E8] break-words">
          STEGO VAULT Documentation
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-[#D7D8C9] max-w-3xl leading-relaxed">
          Technical documentation for architecture, security, APIs, steganography, encryption, and testing.
        </p>
      </div>

      {/* Main Documentation Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Sidebar Navigation */}
        <div className="lg:col-span-4 lg:sticky top-24 space-y-3 w-full">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#D7D8C9] px-2">
            Documentation Modules
          </div>

          <div className="space-y-1.5 glass-panel p-2 rounded-2xl border border-[#3D5228]">
            {navSections.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-medium transition cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#1D321D] text-[#F5F3E8] border border-[#D4A83F]/40 shadow-md font-bold'
                      : 'text-[#D7D8C9] hover:bg-[#192B19] hover:text-[#F5F3E8] border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4A83F]' : 'text-[#A8AD9B]'}`} />
                    <span className="font-semibold">{item.title}</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isActive 
                      ? 'bg-[#192B19] text-[#D4A83F] border-[#D4A83F]/30 font-bold' 
                      : 'bg-[#192B19]/60 text-[#D7D8C9] border-[#3D5228]'
                  }`}>
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl glass-card border border-[#3D5228] text-[11px] font-mono text-[#F5F3E8] space-y-2">
            <div className="text-[#F5F3E8] font-bold flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#D4A83F]" />
              <span>Offline Ready</span>
            </div>
            <p className="leading-relaxed text-[#D7D8C9]">
              All documentation is statically rendered in-memory without requiring active network requests.
            </p>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="lg:col-span-8 space-y-8 min-h-[500px]">
          {/* SECTION 1: ARCHITECTURE */}
          {activeTab === 'architecture' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#3D5228] space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <Layers className="w-4 h-4 text-[#D4A83F]" />
                  <span>Architecture Overview</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">End-to-End System Pipeline</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  StegoVault is architected around a decoupled, multi-tiered pipeline guaranteeing that raw plaintexts never touch pixel buffers, and image streams are strictly contained in volatile memory.
                </p>
              </div>

              {/* Data Flow Diagram Card */}
              <div className="p-6 rounded-3xl glass-card border border-[#3D5228] space-y-4 font-mono text-xs">
                <h3 className="text-sm font-bold text-[#F5F3E8] font-sans">Data Flow Architecture</h3>
                
                <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-3 text-[#F5F3E8]">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#102010] border border-[#3D5228]">
                    <span className="text-[#F5F3E8] font-bold">Client Tier (React 19 + Vite)</span>
                    <span className="text-[#D7D8C9]">Multipart Stream</span>
                  </div>
                  <div className="flex justify-center text-[#D4A83F] font-bold">↓ HTTP /api/stego/*</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#102010] border border-[#3D5228]">
                    <span className="text-[#F5F3E8] font-bold">API Gateway (FastAPI / Uvicorn)</span>
                    <span className="text-[#D7D8C9]">Magic Bytes &amp; Bomb Verification</span>
                  </div>
                  <div className="flex justify-center text-[#D4A83F] font-bold">↓ Ephemeral In-Memory Buffer (io.BytesIO)</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#102010] border border-[#3D5228]">
                    <span className="text-[#D4A83F] font-bold">Cryptography Service (AES-256-GCM + Scrypt)</span>
                    <span className="text-[#D7D8C9]">Key Derivation &amp; AEAD Cipher</span>
                  </div>
                  <div className="flex justify-center text-[#D4A83F] font-bold">↓ Authenticated Container</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#102010] border border-[#3D5228]">
                    <span className="text-[#F5F3E8] font-bold">Steganography Engine (Pillow C-Level LSB)</span>
                    <span className="text-[#D7D8C9]">Sequential RGB Embedding (3 bits/px)</span>
                  </div>
                </div>
              </div>

              {/* Tier Responsibilities Table */}
              <div className="p-6 rounded-3xl glass-card border border-[#3D5228] space-y-4">
                <h3 className="text-sm font-bold text-[#F5F3E8]">Layer Responsibilities</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-[#3D5228] text-[#D7D8C9]">
                        <th className="pb-3 font-semibold">Tier</th>
                        <th className="pb-3 font-semibold">Components</th>
                        <th className="pb-3 font-semibold">Security Function</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D5228]/50 text-[#F5F3E8]">
                      <tr>
                        <td className="py-2.5 font-bold text-[#F5F3E8]">Presentation</td>
                        <td className="py-2.5">React 19, Tailwind CSS v4</td>
                        <td className="py-2.5 text-[#D7D8C9]">Client validation, real-time capacity meter, zero local storage.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-[#F5F3E8]">API Layer</td>
                        <td className="py-2.5">FastAPI, Pydantic, CORS</td>
                        <td className="py-2.5 text-[#D7D8C9]">Decompression bomb guard, magic byte inspection, sanitized errors.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-[#D4A83F]">Crypto Engine</td>
                        <td className="py-2.5">AES-256-GCM, Scrypt KDF</td>
                        <td className="py-2.5 text-[#D7D8C9]">128-bit MAC tag, 16-byte random salt, 12-byte nonce generation.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-[#F5F3E8]">Stego Engine</td>
                        <td className="py-2.5">Pillow, LSB Bytearrays</td>
                        <td className="py-2.5 text-[#D7D8C9]">RGB channel replacement, alpha plane bypass, capacity limits.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: STEGANOGRAPHY */}
          {activeTab === 'steganography' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#3D5228] space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <Binary className="w-4 h-4 text-[#D4A83F]" />
                  <span>Steganographic Theory &amp; Mechanics</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">Least Significant Bit (LSB) Encoding</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  Steganography conceals the existence of secret communications by embedding payload bits into innocent cover media. StegoVault implements spatial-domain LSB embedding across 24-bit lossless PNG and BMP images.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl glass-card border border-[#3D5228] space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#F5F3E8] uppercase">Pixel Channel Mapping</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    Each pixel has Red, Green, and Blue channels (0–255). Replacing bit 0 changes the color intensity by at most ±1 (1/255 ≈ 0.39%), which is undetectable to the human visual system.
                  </p>
                </div>

                <div className="p-5 rounded-2xl glass-card border border-[#3D5228] space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#D4A83F] uppercase">Alpha Channel Protection</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    In RGBA images, the Alpha channel controls transparency. Modifying alpha bits creates halos or transparency glitches. StegoVault deliberately bypasses the Alpha channel, preserving transparency intact.
                  </p>
                </div>
              </div>

              {/* Capacity Formula Card */}
              <div className="p-6 rounded-3xl glass-card border border-[#3D5228] space-y-3">
                <h3 className="text-sm font-bold text-[#F5F3E8] font-mono">Payload Capacity Mathematical Formula</h3>
                <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] font-mono text-xs text-[#F5F3E8] space-y-2">
                  <div>Total Usable Bits = Width × Height × 3 channels</div>
                  <div>Raw Capacity (Bytes) = ⌊(Width × Height × 3) / 8⌋</div>
                  <div>Net Usable Message Capacity = Raw Capacity - 12 Bytes Overhead</div>
                </div>
                <p className="text-xs text-[#D7D8C9]">
                  The 12-byte header overhead consists of an 8-byte magic identifier (<code className="text-[#D4A83F]">b"STEGOV01"</code>) and a 4-byte big-endian payload length integer.
                </p>
              </div>

              {/* Stego Limitations Card */}
              <div className="p-5 rounded-2xl bg-[#192B19] border border-[#3D5228] text-xs text-[#F5F3E8] leading-relaxed space-y-1.5">
                <div className="font-bold font-mono flex items-center space-x-1.5 text-[#D4A83F]">
                  <AlertCircle className="w-4 h-4 text-[#D4A83F]" />
                  <span>Steganography Limitations</span>
                </div>
                <p className="text-[#D7D8C9]">
                  Spatial-domain LSB steganography is fragile against lossy recompression (JPEG), image resizing, or transcoding by social media platforms. The image carrier must remain in a lossless format (PNG or BMP).
                </p>
              </div>
            </div>
          )}

          {/* SECTION 3: ENCRYPTION */}
          {activeTab === 'encryption' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <Lock className="w-4 h-4 text-[#D4A83F]" />
                  <span>Cryptographic Engine</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">AES-256-GCM &amp; Scrypt Key Derivation</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  StegoVault integrates industry-standard Authenticated Encryption with Associated Data (AEAD) to protect message confidentiality and guarantee tamper detection.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#F5F3E8]">Scrypt KDF Parameters (v2 Default)</h4>
                  <ul className="text-xs text-[#D7D8C9] font-mono space-y-1">
                    <li>• Cost parameter (N): 131,072 (2¹⁷, ~128 MiB)</li>
                    <li>• Block size (r): 8 • Parallelization (p): 1</li>
                    <li>• Derived key length: 32 bytes (256 bits)</li>
                    <li>• Salt: 16-byte random (os.urandom)</li>
                    <li>• Legacy v1 (N=2¹⁴) remains decodable</li>
                  </ul>
                </div>

                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#D4A83F]">AES-256-GCM Parameters</h4>
                  <ul className="text-xs text-[#D7D8C9] font-mono space-y-1">
                    <li>• Cipher: AES Galois/Counter Mode</li>
                    <li>• Key length: 256 bits</li>
                    <li>• Nonce (IV): 12-byte random (96 bits)</li>
                    <li>• Authentication tag: 16 bytes (128 bits)</li>
                    <li>• Authenticated Data (AAD): SVCR + v02 + KDF + Salt</li>
                  </ul>
                </div>
              </div>

              {/* Tamper Detection & Wrong Password Behavior */}
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-3">
                <h3 className="text-sm font-bold text-[#F5F3E8]">Tamper Detection &amp; Error Safety</h3>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  During decryption, AES-GCM performs constant-time verification of the 128-bit authentication tag before releasing any plaintext.
                </p>
                <div className="p-4 rounded-2xl bg-[#162716]/80 border border-[#3D5228] text-xs font-mono text-[#F5F3E8] space-y-2">
                  <div><span className="text-rose-400 font-bold">Wrong Password:</span> Scrypt derives a mismatched key. Authentication tag check fails instantly.</div>
                  <div><span className="text-[#D4A83F] font-bold">Bit Modification:</span> If any pixel bit is changed in transit, tag validation aborts.</div>
                  <div><span className="text-[#D4A83F] font-bold">Result:</span> Returns HTTP 400 with a clean error; zero plaintext fragments leaked.</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: API REFERENCE */}
          {activeTab === 'api' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <Terminal className="w-4 h-4 text-[#D4A83F]" />
                  <span>REST API Reference</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">Endpoints Specification</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  FastAPI service exposing multipart file processing and JSON endpoints with zero disk persistence.
                </p>
              </div>

              {/* Endpoint 1: GET /api/health */}
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#162716] text-[#F5F3E8] border border-[#3D5228] text-xs font-mono font-bold">GET</span>
                    <span className="font-mono text-sm font-bold text-[#F5F3E8]">/api/health</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#D4A83F] font-bold">200 OK</span>
                </div>
                <p className="text-xs text-[#D7D8C9]">Verifies backend operational status.</p>
                <div className="p-3 rounded-xl bg-[#102010]/80 border border-[#3D5228] font-mono text-xs text-[#D4A83F] font-bold">
                  {`{"status": "ok"}`}
                </div>
              </div>

              {/* Endpoint 2: POST /api/stego/encode */}
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#162716] text-[#F5F3E8] border border-[#3D5228] text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-[#F5F3E8]">/api/stego/encode</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#D7D8C9]">multipart/form-data</span>
                </div>
                <p className="text-xs text-[#D7D8C9]">Encrypts plaintext with AES-256-GCM and embeds ciphertext into PNG LSBs.</p>
                <div className="text-xs font-mono text-[#D7D8C9] space-y-1">
                  <div><strong className="text-[#F5F3E8]">Inputs:</strong> <code className="text-[#D4A83F]">image</code> (File), <code className="text-[#D4A83F]">message</code> (string), <code className="text-[#D4A83F]">password</code> (string)</div>
                  <div><strong className="text-[#F5F3E8]">Output:</strong> Binary PNG file stream (<code className="text-[#D4A83F]">image/png</code>)</div>
                  <div><strong className="text-[#F5F3E8]">Errors:</strong> 400 (Empty fields/capacity exceeded), 413 (File &gt; 15MB), 422 (Missing inputs)</div>
                </div>
              </div>

              {/* Endpoint 3: POST /api/stego/decode */}
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#162716] text-[#F5F3E8] border border-[#3D5228] text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-[#F5F3E8]">/api/stego/decode</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#D7D8C9]">application/json</span>
                </div>
                <p className="text-xs text-[#D7D8C9]">Extracts LSB bitplane, verifies authentication tag, and decrypts secret message.</p>
                <div className="text-xs font-mono text-[#D7D8C9] space-y-1">
                  <div><strong className="text-[#F5F3E8]">Inputs:</strong> <code className="text-[#D4A83F]">image</code> (File), <code className="text-[#D4A83F]">password</code> (string)</div>
                  <div><strong className="text-[#F5F3E8]">Output:</strong> <code className="text-[#D4A83F]">{`{"success": true, "message": "Secret text"}`}</code></div>
                  <div><strong className="text-[#F5F3E8]">Errors:</strong> 400 (Wrong password, tampered bits, missing StegoVault payload)</div>
                </div>
              </div>

              {/* Endpoint 4: POST /api/stego/analyze */}
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#162716] text-[#F5F3E8] border border-[#3D5228] text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-[#F5F3E8]">/api/stego/analyze</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#D7D8C9]">application/json</span>
                </div>
                <p className="text-xs text-[#D7D8C9]">Inspects image dimensions, capacity, carrier signature, and computes optional MSE/PSNR.</p>
                <div className="text-xs font-mono text-[#D7D8C9] space-y-1">
                  <div><strong className="text-[#F5F3E8]">Inputs:</strong> <code className="text-[#D4A83F]">image</code> (File), optional <code className="text-[#D4A83F]">original_image</code> (File)</div>
                  <div><strong className="text-[#F5F3E8]">Output:</strong> Dimensions, mode, file_size, capacity_bytes, has_stego_payload, comparison</div>
                  <div><strong className="text-[#F5F3E8]">Errors:</strong> 400 (Invalid image, dimension mismatch during comparison)</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <Shield className="w-4 h-4 text-[#D4A83F]" />
                  <span>Defensive Security Architecture</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">Application Hardening &amp; Safeguards</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  StegoVault employs strict input validation, defensive resource limits, and privacy guarantees to defend against common web and binary exploits.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#F5F3E8] uppercase">Anti-Extension Spoofing</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    Client-provided file extensions and MIME headers are untrusted. StegoVault inspects binary magic bytes (<code className="text-[#D4A83F]">\x89PNG\r\n\x1a\n</code> and <code className="text-[#D4A83F]">BM</code>) before processing.
                  </p>
                </div>

                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#D4A83F] uppercase">Decompression Bomb Defense</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    Pillow pixel ceiling is bounded at 25 Megapixels with maximum dimensions of 4096×4096 px. Prevents memory exhaustion attacks via compressed pixel zip bombs.
                  </p>
                </div>

                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#F5F3E8] uppercase">Zero Disk Persistence</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    Cover images, stego images, secret plaintexts, and passphrases are never written to disk or recorded in database tables. All buffers run strictly in RAM.
                  </p>
                </div>

                <div className="p-5 rounded-2xl glass-card border border-[#D4A83F]/25 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-[#D4A83F] uppercase">Sanitized Error Output</h4>
                  <p className="text-xs text-[#D7D8C9] leading-relaxed">
                    Internal Python stack traces, line numbers, and server filesystem paths (<code className="text-[#D4A83F]">C:\...</code>) are completely masked in API responses.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: TESTING */}
          {activeTab === 'testing' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-3">
                <div className="flex items-center space-x-2 text-[#D4A83F] font-mono text-xs uppercase font-bold">
                  <FileCheck2 className="w-4 h-4 text-[#D4A83F]" />
                  <span>Quality Assurance &amp; Verification</span>
                </div>
                <h2 className="text-xl font-bold text-[#F5F3E8]">Automated Test Suites (95 Tests)</h2>
                <p className="text-xs text-[#D7D8C9] leading-relaxed">
                  StegoVault is validated using automated Pytest and HTTPX suites covering unit algorithms, API contracts, fidelity calculations, auth flows, security hardening, and edge cases.
                </p>
              </div>

              <div className="p-6 rounded-3xl glass-card border border-[#D4A83F]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#F5F3E8] font-mono">Test Catalog Summary</h3>
                  <span className="text-xs font-mono text-[#D4A83F] bg-[#162716] border border-[#3D5228] px-2.5 py-0.5 rounded-full font-bold">
                    100% Passing (95 / 95)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#F5F3E8] font-bold">test_steganography.py (13 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">Normal, empty, long, unicode text; capacity bounds; alpha preservation.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#D4A83F] font-bold">test_encryption.py (14 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">Scrypt KDF; AES-GCM AEAD; nonce freshness; bit-flip tamper detection.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#F5F3E8] font-bold">test_api.py + test_analysis.py (19 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">REST endpoints; multipart upload; Shannon entropy, Chi-Square, MSE &amp; PSNR.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#F5F3E8] font-bold">test_auth.py + test_audit.py (16 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">Argon2id auth, HttpOnly JWT sessions, cross-user audit log isolation.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#D4A83F] font-bold">test_security.py + test_rate_limiting.py (12 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">Oversized uploads 413; magic bytes; decompression bombs; endpoint throttling.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#162716]/80 border border-[#3D5228] space-y-1">
                    <span className="text-[#D4A83F] font-bold">test_security_hardening.py (21 Tests)</span>
                    <p className="text-[#D7D8C9] font-sans text-[11px]">Scrypt v2/v1 compat, 12-char policy, 503 concurrency cap, CSRF, XFF defense, timing parity.</p>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-4 rounded-2xl bg-[#102010]/80 border border-[#3D5228] font-mono text-xs flex items-center justify-between">
                    <span className="text-[#D7D8C9]">Run backend tests:</span>
                    <code className="text-[#F5F3E8] bg-[#162716] px-3 py-1 rounded-lg border border-[#3D5228] font-bold">
                      python -m pytest tests/ -v
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
