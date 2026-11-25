import apiClient from "./apiClient";

export const getTransactions = () =>
  apiClient.get("/transactions").then((res) => res.data);

export const createTransaction = (transaction) =>
  apiClient.post("/transactions", transaction).then((res) => res.data);

export const updateTransaction = (id, transaction) =>
  apiClient.put(`/transactions/${id}`, transaction).then((res) => res.data);

export const deleteTransaction = (id) =>
  apiClient.delete(`/transactions/${id}`);

export const getInsights = () =>
  apiClient.get("/insights").then((res) => res.data);

export const getAnalyticsInsights = () =>
  apiClient.get("/insights/analytics").then((res) => res.data);

export const categorizeDescription = (description) =>
  apiClient.post("/categorize", { description }).then((res) => res.data);

export const submitFeedback = (description, category) =>
  apiClient.post("/feedback", { description, category });

// Statement upload & parsing
export const uploadStatement = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return apiClient.post("/upload", formData).then((res) => res.data);
};

export const parseStatement = (file, dateCol, descCol, amountCol) => {
  const formData = new FormData();
  formData.append("file", file);
  return apiClient
    .post(
      `/parse?date_col=${encodeURIComponent(dateCol)}&desc_col=${encodeURIComponent(descCol)}&amount_col=${encodeURIComponent(amountCol)}`,
      formData
    )
    .then((res) => res.data);
};

// Export transactions to a clean downloadable CSV file
export const exportTransactionsToCsv = (transactions, filename = "moneta_transactions.csv") => {
  if (!transactions || transactions.length === 0) return;
  const headers = ["ID", "Date", "Description", "Category", "Amount", "Type"];
  const rows = transactions.map((t) => [
    t.id || "",
    t.date || "",
    `"${(t.description || "").replace(/"/g, '""')}"`,
    t.category || "Other",
    t.amount,
    t.amount >= 0 ? "Income" : "Expense",
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
