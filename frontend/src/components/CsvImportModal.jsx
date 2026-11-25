import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, FileText, AlertCircle, X, Download, ArrowRight, Sparkles } from "lucide-react";
import { parseStatement } from "../utils/api";
import { useToast } from "../context/ToastContext";

// Simple client-side CSV parser fallback if offline/mock
function parseCsvClient(text) {
  const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) return { columns: [], rows: [] };

  const parseRow = (row) => {
    const result = [];
    let current = "";
    let insideQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char === '"') {
        if (insideQuotes && row[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === "," && !insideQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const columns = parseRow(lines[0]).map(col => col.replace(/^"|"$/g, "").trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseRow(lines[i]).map(v => v.replace(/^"|"$/g, "").trim());
    if (values.length === columns.length || values.some(v => v.length > 0)) {
      const rowObj = {};
      columns.forEach((col, idx) => {
        rowObj[col] = values[idx] || "";
      });
      rows.push(rowObj);
    }
  }
  return { columns, rows };
}

// Quick heuristic categorizer for client-side preview
function quickCategorize(desc) {
  const text = (desc || "").toLowerCase();
  if (text.includes("swiggy") || text.includes("zomato") || text.includes("starbucks") || text.includes("cafe") || text.includes("restaurant") || text.includes("grocery") || text.includes("zepto") || text.includes("blinkit") || text.includes("food")) return "Food";
  if (text.includes("uber") || text.includes("ola") || text.includes("metro") || text.includes("petrol") || text.includes("fuel") || text.includes("transit")) return "Transport";
  if (text.includes("amazon") || text.includes("flipkart") || text.includes("myntra") || text.includes("nykaa") || text.includes("shopping") || text.includes("zara")) return "Shopping";
  if (text.includes("netflix") || text.includes("spotify") || text.includes("prime") || text.includes("hotstar") || text.includes("subscription")) return "Subscriptions";
  if (text.includes("rent") || text.includes("maintenance") || text.includes("flat") || text.includes("society")) return "Housing";
  if (text.includes("electricity") || text.includes("water") || text.includes("broadband") || text.includes("wifi") || text.includes("recharge")) return "Utilities";
  if (text.includes("salary") || text.includes("dividend") || text.includes("freelance") || text.includes("bonus") || text.includes("credit")) return "Income";
  if (text.includes("hospital") || text.includes("pharmacy") || text.includes("doctor") || text.includes("clinic") || text.includes("gym")) return "Healthcare";
  if (text.includes("movie") || text.includes("bookmyshow") || text.includes("game") || text.includes("concert")) return "Entertainment";
  if (text.includes("credit card") || text.includes("emi") || text.includes("loan") || text.includes("bank fee") || text.includes("mutual fund")) return "Finance";
  if (text.includes("salon") || text.includes("haircut") || text.includes("spa") || text.includes("grooming") || text.includes("skincare")) return "Personal Care";
  return "Other";
}

function CsvImportModal({ isOpen, onClose, onImportSuccess }) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [columns, setColumns] = useState([]);
  const [previewRows, setPreviewRows] = useState([]);
  const [allParsedRows, setAllParsedRows] = useState([]);

  const [dateCol, setDateCol] = useState("");
  const [descCol, setDescCol] = useState("");
  const [amountCol, setAmountCol] = useState("");
  const [isExpenseDefault, setIsExpenseDefault] = useState(true);

  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }
    setError("");
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const { columns: cols, rows } = parseCsvClient(text);
        if (cols.length === 0 || rows.length === 0) {
          setError("The CSV file appears empty or invalid.");
          return;
        }

        setColumns(cols);
        setPreviewRows(rows.slice(0, 4));
        setAllParsedRows(rows);

        // Smart auto-detect column mappings
        const dateMatch = cols.find(c => /date|txn.?date|time/i.test(c)) || cols[0];
        const descMatch = cols.find(c => /desc|narrat|detail|particular|remark|merchant/i.test(c)) || cols[1] || cols[0];
        const amountMatch = cols.find(c => /amount|debit|withdrawal|total|sum/i.test(c)) || cols[2] || cols[1] || cols[0];

        setDateCol(dateMatch || cols[0]);
        setDescCol(descMatch || cols[1] || cols[0]);
        setAmountCol(amountMatch || cols[2] || cols[0]);
      } catch (err) {
        setError("Error parsing CSV: " + err.message);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleImport = async () => {
    if (!file || !dateCol || !descCol || !amountCol) {
      setError("Please map Date, Description, and Amount columns.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // First attempt backend parse if reachable
      let newTransactions = [];
      try {
        const res = await parseStatement(file, dateCol, descCol, amountCol);
        if (res?.transactions && res.transactions.length > 0) {
          newTransactions = res.transactions;
        }
      } catch {
        // Fallback to client-side parsing
        newTransactions = allParsedRows.map((row, idx) => {
          const rawAmount = parseFloat(String(row[amountCol]).replace(/[^0-9.-]/g, "")) || 0;
          const finalAmount = isExpenseDefault && rawAmount > 0 ? -rawAmount : rawAmount;
          const desc = String(row[descCol] || "Transaction");
          const date = String(row[dateCol] || new Date().toISOString().slice(0, 10));

          return {
            id: Date.now() + idx,
            date: date.slice(0, 10),
            description: desc,
            amount: finalAmount,
            category: quickCategorize(desc),
          };
        });
      }

      if (newTransactions.length > 0) {
        showToast(`Imported ${newTransactions.length} transactions from statement!`, "success");
        onImportSuccess(newTransactions);
        handleReset();
        onClose();
      } else {
        setError("Could not extract any transactions from this file.");
      }
    } catch (err) {
      setError("Import failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSample = () => {
    const sample = `Date,Description,Amount\n2026-11-10,Swiggy Dinner Order,640\n2026-11-11,Uber Ride to Office,280\n2026-11-12,Netflix Monthly,649\n2026-11-12,Freelance Payment,18000\n2026-11-13,Zepto Grocery,845`;
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sample_bank_statement.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setFile(null);
    setColumns([]);
    setPreviewRows([]);
    setAllParsedRows([]);
    setDateCol("");
    setDescCol("");
    setAmountCol("");
    setError("");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: "rgba(14, 23, 19, 0.65)", backdropFilter: "blur(4px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="surface p-6 sm:p-7 w-full max-w-xl max-h-[90vh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start mb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--brass-tint)" }}>
                    <UploadCloud size={16} style={{ color: "var(--brass-strong)" }} />
                  </div>
                  <h2 className="text-lg font-display font-semibold" style={{ color: "var(--ink)" }}>
                    Import Bank Statement
                  </h2>
                </div>
                <p className="text-xs sm:text-sm" style={{ color: "var(--ink-faint)" }}>
                  Upload a CSV statement to parse and auto-categorize transactions.
                </p>
              </div>
              <button
                onClick={onClose}
                className="icon-btn-hover p-1 rounded-md"
                style={{ color: "var(--ink-faint)" }}
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div
                className="mb-4 p-3 rounded-xl flex items-center gap-2 text-xs sm:text-sm"
                style={{ background: "var(--rust-tint)", color: "var(--rust)" }}
              >
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!file ? (
              <div>
                {/* Drag and drop zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                    isDragging ? "scale-[1.01]" : ""
                  }`}
                  style={{
                    borderColor: isDragging ? "var(--brass)" : "var(--hairline-strong)",
                    background: isDragging ? "var(--brass-tint)" : "var(--paper-subtle)",
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files[0])}
                  />
                  <div
                    className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-3"
                    style={{ background: "var(--paper-surface)", boxShadow: "var(--card-shadow)" }}
                  >
                    <UploadCloud size={24} style={{ color: "var(--brass)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--ink)" }}>
                    Click to browse or drop your CSV file here
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                    Supports HDFC, ICICI, SBI, Axis, or custom CSV bank statements
                  </p>
                </div>

                {/* Sample download pill */}
                <div className="mt-4 flex items-center justify-between text-xs" style={{ color: "var(--ink-soft)" }}>
                  <span>Don't have a file ready?</span>
                  <button
                    type="button"
                    onClick={handleDownloadSample}
                    className="inline-flex items-center gap-1 font-medium hover:underline"
                    style={{ color: "var(--brass-strong)" }}
                  >
                    <Download size={13} />
                    Download Sample CSV
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* File preview pill */}
                <div
                  className="flex items-center justify-between p-3 rounded-xl mb-4"
                  style={{ background: "var(--paper-subtle)", border: "1px solid var(--hairline)" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={18} style={{ color: "var(--brass)" }} />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium truncate" style={{ color: "var(--ink)" }}>
                        {file.name}
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--ink-faint)" }}>
                        {allParsedRows.length} rows found · {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs px-2.5 py-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    style={{ color: "var(--rust)" }}
                  >
                    Change File
                  </button>
                </div>

                {/* Column Mapping Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  <div>
                    <label className="text-xs font-semibold block mb-1" style={{ color: "var(--ink-soft)" }}>
                      Date Column
                    </label>
                    <select
                      value={dateCol}
                      onChange={(e) => setDateCol(e.target.value)}
                      className="field py-1.5 text-xs"
                    >
                      {columns.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1" style={{ color: "var(--ink-soft)" }}>
                      Description Column
                    </label>
                    <select
                      value={descCol}
                      onChange={(e) => setDescCol(e.target.value)}
                      className="field py-1.5 text-xs"
                    >
                      {columns.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1" style={{ color: "var(--ink-soft)" }}>
                      Amount Column
                    </label>
                    <select
                      value={amountCol}
                      onChange={(e) => setAmountCol(e.target.value)}
                      className="field py-1.5 text-xs"
                    >
                      {columns.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Expense sign toggle */}
                <div className="flex items-center justify-between p-2.5 rounded-xl mb-4 text-xs" style={{ background: "var(--paper-subtle)" }}>
                  <span style={{ color: "var(--ink-soft)" }}>Treat positive numbers as:</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setIsExpenseDefault(true)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        isExpenseDefault ? "bg-red-500/15 text-red-700 dark:text-red-400 font-semibold" : ""
                      }`}
                    >
                      Expenses (-)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsExpenseDefault(false)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        !isExpenseDefault ? "bg-green-500/15 text-green-700 dark:text-green-400 font-semibold" : ""
                      }`}
                    >
                      Income (+)
                    </button>
                  </div>
                </div>

                {/* Preview Table */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-faint)" }}>
                      Preview (First {previewRows.length} rows)
                    </p>
                    <span className="text-[11px] flex items-center gap-1" style={{ color: "var(--brass-strong)" }}>
                      <Sparkles size={11} /> Auto-categorization enabled
                    </span>
                  </div>
                  <div className="rounded-xl overflow-hidden border" style={{ borderColor: "var(--hairline)" }}>
                    <table className="w-full text-xs text-left">
                      <thead style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}>
                        <tr>
                          <th className="p-2.5 font-medium">Date</th>
                          <th className="p-2.5 font-medium">Description</th>
                          <th className="p-2.5 font-medium">AI Category</th>
                          <th className="p-2.5 font-medium text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--hairline)" }}>
                        {previewRows.map((r, i) => {
                          const desc = r[descCol] || "-";
                          const cat = quickCategorize(desc);
                          const amt = r[amountCol] || "0";
                          return (
                            <tr key={i} style={{ background: "var(--paper-surface)" }}>
                              <td className="p-2.5 font-mono" style={{ color: "var(--ink-soft)" }}>
                                {String(r[dateCol] || "").slice(0, 10)}
                              </td>
                              <td className="p-2.5 font-medium max-w-[140px] truncate" style={{ color: "var(--ink)" }}>
                                {desc}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                                  style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
                                >
                                  {cat}
                                </span>
                              </td>
                              <td className="p-2.5 text-right font-mono font-medium tabular" style={{ color: "var(--ink)" }}>
                                {amt}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors"
                    style={{ border: "1px solid var(--hairline)", color: "var(--ink-soft)" }}
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleImport}
                    disabled={loading}
                    className="btn-brass flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        Importing…
                      </>
                    ) : (
                      <>
                        Import {allParsedRows.length} Transactions
                        <ArrowRight size={15} />
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CsvImportModal;