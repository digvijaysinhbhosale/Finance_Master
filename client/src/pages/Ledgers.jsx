import React, { useEffect, useState } from "react";
import API from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import "./Ledgers.css";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export default function Ledgers() {
  const [ledgers, setLedgers] = useState([]);
  const [heads, setHeads] = useState([]);
  const [isUniqueName, setIsUniqueName] = useState(true);
  const [form, setForm] = useState({
    cal_cahid: "",
    cal_code: "",
    cal_name: "",
    cal_description: "",
    cal_active: 1,
    cal_drcr: "DR",
    cal_distrreqd: 0,
    cal_isbank: 0,
    cal_iscash: 0,
    cal_isapproved: 1,
  });
  const [editing, setEditing] = useState(null);

  // ✅ Enhanced Search state with user-friendly filters
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    head: "",
    code: "",
    name: "",
    accountType: "all", // all, bank, cash, none
    drcr: "all", // all, DR, CR
    status: "all", // all, active, inactive
  });

  // ✅ Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    head: true,
    code: true,
    name: true,
    accountType: true,
    drcr: true,
    status: true,
    actions: true,
  });
  const [showColumnFilter, setShowColumnFilter] = useState(false);

  // 🔹 Excel-like column filter states
  const [columnFilters, setColumnFilters] = useState({
    cah_name: [],
    cal_code: [],
    cal_name: [],
    accountType: [],
    cal_drcr: [],
    cal_active: []
  });
  const [activeFilter, setActiveFilter] = useState(null);

  // 🔹 UPDATED: Download modal state with dropdown
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState({
    head: true,
    code: true,
    name: true,
    accountType: true,
    drcr: true,
    status: true,
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);

  // 🔹 NEW: Download loading state
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');

  // ✅ Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 5;
  const pagesPerGroup = 10;

  // 🔹 Parent Head Search State
  const [parentHeadInput, setParentHeadInput] = useState('');

  // ✅ Load Ledgers & Heads - UPDATED with sorting
  const load = async () => {
    try {
      const [{ data: ledgerData }, { data: headData }] = await Promise.all([
        API.get("/cals"),
        API.get("/cahs"),
      ]);

      // Sort ledgers by ID in descending order (newest first)
      const sortedLedgers = ledgerData.sort((a, b) => b.cal_id - a.cal_id);

      setLedgers(sortedLedgers);
      setHeads(headData);
    } catch (err) {
      console.error(err);
      alert("Error loading data");
    }
  };

  useEffect(() => {
    load();
  }, []);

  // 🔹 NEW: User-friendly search filter handlers
  const handleSearchFilterChange = (field, value) => {
    setSearchFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 🔹 NEW: Apply search filters
  const applySearchFilters = () => {
    // Build search term from filters
    let searchQuery = "";

    if (searchFilters.head) {
      searchQuery += `head:${searchFilters.head} `;
    }
    if (searchFilters.code) {
      searchQuery += `code:${searchFilters.code} `;
    }
    if (searchFilters.name) {
      searchQuery += `name:${searchFilters.name} `;
    }
    if (searchFilters.accountType !== "all") {
      searchQuery += `type:${searchFilters.accountType} `;
    }
    if (searchFilters.drcr !== "all") {
      searchQuery += `drcr:${searchFilters.drcr} `;
    }
    if (searchFilters.status !== "all") {
      searchQuery += `status:${searchFilters.status} `;
    }

    setSearchTerm(searchQuery.trim());
    setShowSearchPanel(false);
  };

  // 🔹 NEW: Clear all search filters
  const clearSearchFilters = () => {
    setSearchFilters({
      head: "",
      code: "",
      name: "",
      accountType: "all",
      drcr: "all",
      status: "all"
    });
    setSearchTerm("");
  };

  // 🔹 NEW: Check if any search filters are active
  const hasActiveSearchFilters = Object.values(searchFilters).some(value =>
    value !== "" && value !== "all"
  );

  // ✅ UPDATED: Filter ledgers based on user-friendly search filters AND column filters
  const filteredLedgers = ledgers.filter((ledger) => {
    // Apply user-friendly search filters
    if (hasActiveSearchFilters || searchTerm) {
      let matchesSearch = true;

      // Check head filter
      if (searchFilters.head && matchesSearch) {
        const headName = `${ledger.cah_name} (${ledger.cat_name})`.toLowerCase();
        matchesSearch = headName.includes(searchFilters.head.toLowerCase());
      }

      // Check code filter
      if (searchFilters.code && matchesSearch) {
        matchesSearch = ledger.cal_code?.toLowerCase().includes(searchFilters.code.toLowerCase());
      }

      // Check name filter
      if (searchFilters.name && matchesSearch) {
        matchesSearch = ledger.cal_name?.toLowerCase().includes(searchFilters.name.toLowerCase());
      }

      // Check account type filter
      if (searchFilters.accountType !== "all" && matchesSearch) {
        if (searchFilters.accountType === "bank") {
          matchesSearch = ledger.cal_isbank === 1;
        } else if (searchFilters.accountType === "cash") {
          matchesSearch = ledger.cal_iscash === 1;
        } else if (searchFilters.accountType === "none") {
          matchesSearch = ledger.cal_isbank === 0 && ledger.cal_iscash === 0;
        }
      }

      // Check drcr filter
      if (searchFilters.drcr !== "all" && matchesSearch) {
        matchesSearch = ledger.cal_drcr === searchFilters.drcr;
      }

      // Check status filter
      if (searchFilters.status !== "all" && matchesSearch) {
        matchesSearch = ledger.cal_active === (searchFilters.status === "active" ? 1 : 0);
      }

      // Fallback to original search term if no filters but search term exists
      if (!hasActiveSearchFilters && searchTerm && matchesSearch) {
        const searchLower = searchTerm.toLowerCase();
        matchesSearch =
          ledger.cal_code?.toLowerCase().includes(searchLower) ||
          ledger.cal_name?.toLowerCase().includes(searchLower) ||
          ledger.cah_name?.toLowerCase().includes(searchLower) ||
          ledger.cat_name?.toLowerCase().includes(searchLower) ||
          (ledger.cal_isbank ? "bank" : ledger.cal_iscash ? "cash" : "")?.toLowerCase().includes(searchLower) ||
          ledger.cal_drcr?.toLowerCase().includes(searchLower) ||
          (ledger.cal_active ? "active" : "inactive")?.includes(searchLower);
      }

      if (!matchesSearch) return false;
    }

    // Apply column filters
    for (const [column, filters] of Object.entries(columnFilters)) {
      if (filters.length > 0) {
        let cellValue;
        if (column === 'cah_name') {
          cellValue = `${ledger.cah_name} (${ledger.cat_name})`;
        } else if (column === 'accountType') {
          cellValue = ledger.cal_isbank ? "Bank" : ledger.cal_iscash ? "Cash" : "";
        } else if (column === 'cal_active') {
          cellValue = ledger.cal_active ? "Active" : "Inactive";
        } else {
          cellValue = ledger[column];
        }

        if (!filters.includes(cellValue)) return false;
      }
    }

    return true;
  });

  // 🔹 Check if any filters are active
  const hasActiveFilters = Object.values(columnFilters).some(filters => filters.length > 0) ||
    hasActiveSearchFilters ||
    searchTerm;

  // ✅ Reset pagination when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, columnFilters, searchFilters]);

  // ✅ Pagination calculations
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredLedgers.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(filteredLedgers.length / recordsPerPage);

  // Calculate page groups
  const currentPageGroup = Math.ceil(currentPage / pagesPerGroup);
  const startPage = (currentPageGroup - 1) * pagesPerGroup + 1;
  const endPage = Math.min(startPage + pagesPerGroup - 1, totalPages);

  // Navigation functions
  const goToPage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const goToNextGroup = () => {
    const nextGroupStart = currentPageGroup * pagesPerGroup + 1;
    if (nextGroupStart <= totalPages) {
      setCurrentPage(nextGroupStart);
    }
  };

  const goToPrevGroup = () => {
    const prevGroupStart = (currentPageGroup - 2) * pagesPerGroup + 1;
    if (prevGroupStart >= 1) {
      setCurrentPage(prevGroupStart);
    }
  };

  // Generate page numbers for current group
  const pageNumbers = [];
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  // Handle show/hide column
  const toggleColumn = (col) => {
    setVisibleColumns((prev) => ({ ...prev, [col]: !prev[col] }));
  };

  // 🔹 Get unique values for each column for filter options
  const getColumnValues = (column) => {
    const values = ledgers.map(l => {
      if (column === 'cah_name') {
        return `${l.cah_name} (${l.cat_name})`;
      } else if (column === 'accountType') {
        return l.cal_isbank ? "Bank" : l.cal_iscash ? "Cash" : "";
      } else if (column === 'cal_active') {
        return l.cal_active ? "Active" : "Inactive";
      }
      return l[column];
    }).filter(Boolean);
    return [...new Set(values)].sort();
  };

  // 🔹 Toggle filter for a column
  const toggleFilter = (column, value) => {
    setColumnFilters(prev => {
      const currentFilters = prev[column] || [];
      if (currentFilters.includes(value)) {
        return {
          ...prev,
          [column]: currentFilters.filter(v => v !== value)
        };
      } else {
        return {
          ...prev,
          [column]: [...currentFilters, value]
        };
      }
    });
  };

  // 🔹 Select all values for a column
  const selectAllColumn = (column) => {
    const allValues = getColumnValues(column);
    setColumnFilters(prev => ({
      ...prev,
      [column]: allValues
    }));
  };

  // 🔹 Clear all filters for a column
  const clearColumnFilter = (column) => {
    setColumnFilters(prev => ({
      ...prev,
      [column]: []
    }));
  };

  // 🔹 Clear all filters
  const clearAllFilters = () => {
    setColumnFilters({
      cah_name: [],
      cal_code: [],
      cal_name: [],
      accountType: [],
      cal_drcr: [],
      cal_active: []
    });
    clearSearchFilters();
  };

  // 🔹 VALIDATION: Check if form has duplicate name
  const validateForm = () => {
    const name = form.cal_name.trim().toLowerCase();

    // During editing, exclude the current record from validation
    const otherLedgers = editing ? ledgers.filter(l => l.cal_id !== editing.cal_id) : ledgers;

    const isNameDuplicate = otherLedgers.some(l =>
      l.cal_name.trim().toLowerCase() === name
    );

    return {
      isNameDuplicate,
      isValid: !isNameDuplicate
    };
  };

  // ✅ Auto-generate ledger code based on selected Account Head
  const handleHeadChange = (selectedOption) => {
    const selectedHead = heads.find((h) => h.cah_id === selectedOption?.value);
    if (selectedHead) {
      const ledgersUnderHead = ledgers.filter(
        (l) => l.cal_cahid === selectedHead.cah_id
      );
      const nextNumber = ledgersUnderHead.length + 1;
      const autoCode = `${selectedHead.cah_code}-${String(nextNumber).padStart(
        3,
        "0"
      )}`;
      setForm({
        ...form,
        cal_cahid: selectedHead.cah_id,
        cal_code: autoCode,
      });
    } else {
      setForm({ ...form, cal_cahid: "", cal_code: "" });
    }
  };

  // ✅ Submit form - UPDATED with immediate UI update
  const submit = async (e) => {
    e.preventDefault();

    // Validate duplicate name
    const validation = validateForm();

    if (validation.isNameDuplicate) {
      alert('This name already exists. Please enter a unique name.');
      return;
    }

    try {
      if (editing) {
        await API.put(`/cals/${editing.cal_id}`, form);
        alert("Ledger updated successfully!");
        setEditing(null);
        await load(); // Reload to get updated data
      } else {
        const response = await API.post("/cals", form);
        alert("Ledger added successfully!");

        // Immediately add the new ledger to the top of the list
        const newLedger = response.data;
        if (newLedger) {
          setLedgers(prevLedgers => [newLedger, ...prevLedgers]);
        }
      }

      setForm({
        cal_cahid: "",
        cal_code: "",
        cal_name: "",
        cal_description: "",
        cal_active: 1,
        cal_drcr: "DR",
        cal_distrreqd: 0,
        cal_isbank: 0,
        cal_iscash: 0,
        cal_isapproved: 1,
      });

      // Only reload if editing, otherwise we've already updated the state
      if (editing) {
        await load();
      }
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  // ✅ Edit existing ledger
  const edit = (l) => {
    setEditing(l);
    setForm({
      cal_cahid: l.cal_cahid,
      cal_code: l.cal_code,
      cal_name: l.cal_name,
      cal_description: l.cal_description,
      cal_active: l.cal_active,
      cal_drcr: l.cal_drcr,
      cal_distrreqd: l.cal_distrreqd,
      cal_isbank: l.cal_isbank,
      cal_iscash: l.cal_iscash,
      cal_isapproved: l.cal_isapproved,
    });

    // Reset validation state when editing
    setIsUniqueName(true);
  };

  // ✅ Delete ledger
  const remove = async (id) => {
    if (!window.confirm("Delete ledger?")) return;
    try {
      await API.delete(`/cals/${id}`);
      alert("Ledger deleted successfully!");
      await load();
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  // Real-time validation for name
  const handleNameChange = (e) => {
    const value = e.target.value;
    // Allow only letters and spaces
    if (/^[A-Za-z\s]*$/.test(value)) {
      setForm({ ...form, cal_name: value });

      // Real-time validation for name
      const otherLedgers = editing ? ledgers.filter(l => l.cal_id !== editing.cal_id) : ledgers;
      const isDuplicate = otherLedgers.some(l =>
        l.cal_name.trim().toLowerCase() === value.trim().toLowerCase()
      );
      setIsUniqueName(!isDuplicate);
    }
  };

  // 🔹 UPDATED: Download modal handlers with dropdown
  const handleDownloadClick = () => {
    // Initialize selected columns with current visible columns
    setSelectedColumns({
      head: visibleColumns.head,
      code: visibleColumns.code,
      name: visibleColumns.name,
      accountType: visibleColumns.accountType,
      drcr: visibleColumns.drcr,
      status: visibleColumns.status,
    });
    setShowDownloadModal(true);
    setShowColumnDropdown(false); // Close dropdown when modal opens
  };

  const handleColumnToggle = (column) => {
    setSelectedColumns(prev => ({
      ...prev,
      [column]: !prev[column]
    }));
  };

  const selectAllColumns = () => {
    setSelectedColumns({
      head: true,
      code: true,
      name: true,
      accountType: true,
      drcr: true,
      status: true,
    });
  };

  const deselectAllColumns = () => {
    setSelectedColumns({
      head: false,
      code: false,
      name: false,
      accountType: false,
      drcr: false,
      status: false,
    });
  };

  // 🔹 UPDATED: Excel & PDF export with column selection and loading state
  const handleDownload = async (format) => {
    // Check if at least one column is selected
    const selectedColumnCount = Object.values(selectedColumns).filter(Boolean).length;
    if (selectedColumnCount === 0) {
      alert('Please select at least one column to download.');
      return;
    }

    setIsDownloading(true);
    setDownloadProgress(`Preparing ${format.toUpperCase()} file...`);
    setShowDownloadModal(false);

    try {
      // Use filtered data for download
      const dataToDownload = searchTerm || hasActiveFilters ? filteredLedgers : ledgers;

      // Simulate some delay to show loading state (optional)
      await new Promise(resolve => setTimeout(resolve, 500));

      if (format === 'pdf') {
        setDownloadProgress('Generating PDF document...');

        const doc = new jsPDF();

        // Add title
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text(
          "Ledgers List",
          doc.internal.pageSize.getWidth() / 2,
          20,
          { align: "center" }
        );

        // Add search and filter info
        let infoText = '';
        if (searchTerm) {
          infoText += `Search: "${searchTerm}"`;
        }
        if (hasActiveFilters) {
          if (infoText) infoText += ' | ';
          infoText += 'Filters applied';
        }
        if (infoText) {
          doc.setFontSize(10);
          doc.setTextColor(100);
          doc.text(
            infoText,
            14,
            30
          );
        }

        // Define columns based on selection
        const headers = ["#"];

        if (selectedColumns.head) headers.push("Head");
        if (selectedColumns.code) headers.push("Code");
        if (selectedColumns.name) headers.push("Name");
        if (selectedColumns.accountType) headers.push("Account Type");
        if (selectedColumns.drcr) headers.push("DR/CR");
        if (selectedColumns.status) headers.push("Status");

        setDownloadProgress('Adding table data to PDF...');

        autoTable(doc, {
          head: [headers],
          body: dataToDownload.map((l, i) => {
            const row = [i + 1];
            if (selectedColumns.head) row.push(`${l.cah_name} (${l.cat_name})`);
            if (selectedColumns.code) row.push(l.cal_code);
            if (selectedColumns.name) row.push(l.cal_name);
            if (selectedColumns.accountType) row.push(l.cal_isbank ? "Bank" : l.cal_iscash ? "Cash" : "");
            if (selectedColumns.drcr) row.push(l.cal_drcr);
            if (selectedColumns.status) row.push(l.cal_active ? "Active" : "Inactive");
            return row;
          }),
          startY: infoText ? 35 : 25,
          theme: "grid",
          styles: {
            fontSize: 10,
            cellPadding: 4,
            lineColor: [220, 220, 220],
            lineWidth: 0.2,
          },
          headStyles: {
            fillColor: [0, 123, 255],
            textColor: [255, 255, 255],
            fontStyle: "bold",
          },
          alternateRowStyles: { fillColor: [245, 245, 245] },
          margin: { top: infoText ? 40 : 30 },
          didDrawPage: (data) => {
            const pageHeight = doc.internal.pageSize.height;
            doc.setFontSize(9);
            doc.setTextColor(100);
            doc.text(
              `Generated on: ${new Date().toLocaleDateString()}`,
              data.settings.margin.left,
              pageHeight - 10
            );
            doc.text(
              `Page ${doc.internal.getNumberOfPages()}`,
              doc.internal.pageSize.width - 30,
              pageHeight - 10
            );
          },
        });

        setDownloadProgress('Finalizing PDF...');
        await new Promise(resolve => setTimeout(resolve, 300));

        doc.save("Ledgers_List.pdf");
        setDownloadProgress('PDF download completed!');

      } else if (format === 'excel') {
        try {
          setDownloadProgress('Creating Excel workbook...');

          // Create a new workbook
          const workbook = new ExcelJS.Workbook();
          const worksheet = workbook.addWorksheet('Ledgers List');

          // Add title row
          const titleRow = worksheet.getRow(1);
          titleRow.getCell(1).value = 'Ledgers List';

          // Calculate merge range based on selected columns
          const columnCount = 1 + Object.values(selectedColumns).filter(Boolean).length;
          const mergeRange = `A1:${String.fromCharCode(64 + columnCount)}1`;
          worksheet.mergeCells(mergeRange);

          // Style title row
          titleRow.getCell(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF2C5FAA' } // Dark Blue
          };
          titleRow.getCell(1).font = {
            name: 'Arial',
            size: 16,
            bold: true,
            color: { argb: 'FFFFFFFF' } // White
          };
          titleRow.getCell(1).alignment = {
            vertical: 'middle',
            horizontal: 'center'
          };
          titleRow.getCell(1).border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          titleRow.height = 25;

          // Add info row if needed
          let currentRow = 2;
          let infoText = '';
          if (searchTerm) {
            infoText += `Search: "${searchTerm}"`;
          }
          if (hasActiveFilters) {
            if (infoText) infoText += ' | ';
            infoText += 'Filters applied';
          }

          if (infoText) {
            const infoRow = worksheet.getRow(currentRow);
            infoRow.getCell(1).value = infoText;
            worksheet.mergeCells(`A${currentRow}:${String.fromCharCode(64 + columnCount)}${currentRow}`);
            infoRow.getCell(1).fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF0F0F0' } // Light Gray
            };
            infoRow.getCell(1).font = {
              name: 'Arial',
              size: 10,
              italic: true,
              color: { argb: 'FF666666' } // Gray
            };
            infoRow.getCell(1).alignment = {
              vertical: 'middle',
              horizontal: 'center'
            };
            infoRow.getCell(1).border = {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' }
            };
            infoRow.height = 20;
            currentRow++;
          }

          // Add empty row
          currentRow++;

          // Define headers based on selection
          const headers = ['#'];
          if (selectedColumns.head) headers.push('Head');
          if (selectedColumns.code) headers.push('Code');
          if (selectedColumns.name) headers.push('Name');
          if (selectedColumns.accountType) headers.push('Account Type');
          if (selectedColumns.drcr) headers.push('DR/CR');
          if (selectedColumns.status) headers.push('Status');

          const headerRow = worksheet.getRow(currentRow);

          setDownloadProgress('Setting up Excel headers...');

          // Set header values and styles
          headers.forEach((header, index) => {
            const cell = headerRow.getCell(index + 1);
            cell.value = header;
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF4F81BD' } // Medium Blue
            };
            cell.font = {
              name: 'Arial',
              size: 12,
              bold: true,
              color: { argb: 'FFFFFFFF' } // White
            };
            cell.alignment = {
              vertical: 'middle',
              horizontal: 'center'
            };
            cell.border = {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' }
            };
          });

          headerRow.height = 25;
          currentRow++;

          setDownloadProgress('Adding data to Excel worksheet...');

          // Add data rows
          dataToDownload.forEach((ledger, index) => {
            const row = worksheet.getRow(currentRow);
            const isEvenRow = (currentRow % 2) === 0;

            const rowData = [index + 1];
            if (selectedColumns.head) rowData.push(`${ledger.cah_name} (${ledger.cat_name})`);
            if (selectedColumns.code) rowData.push(ledger.cal_code);
            if (selectedColumns.name) rowData.push(ledger.cal_name);
            if (selectedColumns.accountType) rowData.push(ledger.cal_isbank ? "Bank" : ledger.cal_iscash ? "Cash" : "");
            if (selectedColumns.drcr) rowData.push(ledger.cal_drcr);
            if (selectedColumns.status) rowData.push(ledger.cal_active ? 'Active' : 'Inactive');

            // Set cell values and apply styles
            rowData.forEach((value, colIndex) => {
              const cell = row.getCell(colIndex + 1);
              cell.value = value;

              // Base styling for all cells
              cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: isEvenRow ? 'FFFFFFFF' : 'FFF8F9FA' } // Alternating colors
              };
              cell.font = {
                name: 'Arial',
                size: 11
              };
              cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
              };

              // Center align for specific columns
              if (colIndex === 0 || colIndex === headers.length - 2 || colIndex === headers.length - 1) { // #, DR/CR, Status columns
                cell.alignment = {
                  vertical: 'middle',
                  horizontal: 'center'
                };
              } else {
                cell.alignment = {
                  vertical: 'middle',
                  horizontal: 'left'
                };
              }

              // Special styling for status column
              if (selectedColumns.status && colIndex === headers.length - 1 && headers[headers.length - 1] === 'Status') {
                if (value === 'Active') {
                  cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: isEvenRow ? 'FFD4EDDA' : 'FFE8F5E8' } // Light Green
                  };
                  cell.font = {
                    ...cell.font,
                    color: { argb: 'FF155724' }, // Dark Green
                    bold: true
                  };
                } else if (value === 'Inactive') {
                  cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: isEvenRow ? 'FFF8D7DA' : 'FFFDEAEC' } // Light Red
                  };
                  cell.font = {
                    ...cell.font,
                    color: { argb: 'FF721C24' }, // Dark Red
                    bold: true
                  };
                }
              }
            });

            row.height = 20;
            currentRow++;
          });

          setDownloadProgress('Setting column widths and formatting...');

          // Set column widths
          const columnWidths = [{ width: 8 }]; // Sr.No
          if (selectedColumns.head) columnWidths.push({ width: 25 });
          if (selectedColumns.code) columnWidths.push({ width: 15 });
          if (selectedColumns.name) columnWidths.push({ width: 25 });
          if (selectedColumns.accountType) columnWidths.push({ width: 15 });
          if (selectedColumns.drcr) columnWidths.push({ width: 8 });
          if (selectedColumns.status) columnWidths.push({ width: 12 });

          worksheet.columns = columnWidths;

          setDownloadProgress('Generating Excel file...');

          // Generate Excel file
          const buffer = await workbook.xlsx.writeBuffer();
          const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          });

          setDownloadProgress('Finalizing download...');
          await new Promise(resolve => setTimeout(resolve, 300));

          saveAs(blob, 'Ledgers_List.xlsx');
          setDownloadProgress('Excel download completed!');

          await new Promise(resolve => setTimeout(resolve, 500));

        } catch (error) {
          console.error('Error generating Excel file:', error);
          alert('Error generating Excel file. Please try again.');
        }
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Error during download. Please try again.');
    } finally {
      setIsDownloading(false);
      setDownloadProgress('');
    }
  };

  // ✅ Import Excel - UPDATED with immediate UI update
  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(sheet);

        if (!jsonData.length) {
          alert("No valid data found in Excel file.");
          return;
        }

        if (!window.confirm(`Import ${jsonData.length} records from Excel?`))
          return;

        let importedCount = 0;
        let errorCount = 0;
        const importedLedgers = [];

        for (const row of jsonData) {
          try {
            // Check for duplicate name before importing
            const isNameDuplicate = ledgers.some(l => l.cal_name === row.Name);

            if (isNameDuplicate) {
              console.error(`Name "${row.Name}" already exists`);
              errorCount++;
              continue;
            }

            const newLedger = {
              cal_cahid:
                heads.find((h) => h.cah_name === row.Head)?.cah_id || "",
              cal_code: row.Code || "",
              cal_name: row.Name || "",
              cal_description: row.Description || "",
              cal_active: row.Active === "Active" ? 1 : 0,
              cal_drcr: row["DR/CR"] || "DR",
              cal_distrreqd: 0,
              cal_isbank: 0,
              cal_iscash: 0,
              cal_isapproved: 1,
            };

            if (newLedger.cal_cahid && newLedger.cal_code && newLedger.cal_name) {
              const response = await API.post("/cals", newLedger);
              importedCount++;
              // Store the new ledger to add to state
              if (response.data) {
                importedLedgers.push(response.data);
              }
            }
          } catch (err) {
            console.error(`Failed to import row:`, row, err);
            errorCount++;
          }
        }

        // Add imported ledgers to the top of the list
        if (importedLedgers.length > 0) {
          setLedgers(prevLedgers => [...importedLedgers, ...prevLedgers]);
        }

        if (errorCount > 0) {
          alert(`Import completed with ${errorCount} error(s). ${importedCount} ledgers imported successfully.`);
        } else {
          alert(`Excel data imported successfully! ${importedCount} ledgers imported.`);
        }

        // Reload to ensure data consistency
        await load();
      };

      reader.readAsArrayBuffer(file);
    } catch (err) {
      console.error(err);
      alert("Error importing Excel file");
    }
  };

  return (
    <div className="container py-4">
      {/* 🔹 NEW: Download Loader Overlay */}
      {isDownloading && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">
                  <i className="bi bi-download me-2"></i>
                  Downloading File
                </h5>
              </div>
              <div className="modal-body text-center">
                <div className="mb-3">
                  <div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
                <h6 className="text-primary">{downloadProgress}</h6>
                <p className="text-muted small mt-2">
                  Please wait while we prepare your download...
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Ledger Form */}
      <div className="card shadow-lg border-0">
        <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <h3 className="mb-0 bi bi-wallet2 me-1 fw-bold">
            {editing ? 'Edit Ledger' : ' Add New Ledger'}
          </h3>
        </div>
        <div className="card-body">
          <form onSubmit={submit} className="row g-3">
            {/* ✅ Account Head with Search */}
            <div className="col-md-3">
              <label className="form-label">Account Head</label>
              <Select
                options={heads
                  .filter(h =>
                    !parentHeadInput ||
                    h.cah_name.toLowerCase().includes(parentHeadInput.toLowerCase()) ||
                    h.cah_code.toLowerCase().includes(parentHeadInput.toLowerCase())
                  )
                  .slice(0, 50) // Limit to 50 records
                  .map(h => ({
                    value: h.cah_id,
                    label: `${h.cah_name} (${h.cah_code})`
                  }))
                }
                value={heads.filter(h => h.cah_id === form.cal_cahid).map(h => ({
                  value: h.cah_id,
                  label: `${h.cah_name} (${h.cah_code})`
                }))[0] || null}
                onChange={handleHeadChange}
                onInputChange={setParentHeadInput}
                inputValue={parentHeadInput}
                placeholder="Search account head..."
                isClearable
                isSearchable
                noOptionsMessage={({ inputValue }) =>
                  inputValue ? "No matching heads found" : "Start typing to search heads"
                }
                components={{
                  DropdownIndicator: () => <i className="bi bi-search me-2"></i>,
                  ClearIndicator: () => <i className="bi bi-x"></i>,
                }}
                styles={{
                  control: (base) => ({
                    ...base,
                    minHeight: '38px',
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                  option: (base, state) => ({
                    ...base,
                    backgroundColor: state.isFocused ? '#e9ecef' : 'white',
                    color: 'black',
                    ':active': {
                      backgroundColor: '#0d6efd',
                      color: 'white'
                    }
                  }),
                }}
              />
              <small className="text-muted">
                <i className="bi bi-info-circle me-1"></i>
                Search by Name (showing max 50 results)
              </small>
            </div>

            <div className="col-md-2">
              <label className="form-label">Code</label>
              <input
                className="form-control bg-secondary bg-opacity-50 fw-bold"
                placeholder="Auto-Generated"
                value={form.cal_code}
                readOnly
              />
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">Name *</label>
              <input
                className={`form-control ${form.cal_name && (!/^[A-Za-z\s]+$/.test(form.cal_name) || !isUniqueName)
                  ? "is-invalid"
                  : ""
                  }`}
                placeholder="Name"
                value={form.cal_name}
                onChange={handleNameChange}
                required
              />
              {form.cal_name && !/^[A-Za-z\s]+$/.test(form.cal_name) && (
                <small className="text-danger">Only letters are allowed.</small>
              )}
              {!isUniqueName && (
                <small className="text-danger">
                  This name already exists. Please enter a unique one.
                </small>
              )}
            </div>

            {/* ✅ Description Field */}
            <div className="col-md-3">
              <label className="form-label">Description</label>
              <input
                className="form-control"
                placeholder="Enter description"
                value={form.cal_description}
                onChange={(e) =>
                  setForm({ ...form, cal_description: e.target.value })
                }
              />
            </div>

            {/* ✅ Account Type Field */}
            <div className="col-md-3">
              <label className="form-label">Account Type</label>
              <select
                className="form-select"
                value={
                  form.cal_isbank === 1
                    ? 'bank'
                    : form.cal_iscash === 1
                      ? 'cash'
                      : 'none'
                }
                onChange={(e) => {
                  const value = e.target.value;
                  setForm({
                    ...form,
                    cal_isbank: value === 'bank' ? 1 : 0,
                    cal_iscash: value === 'cash' ? 1 : 0,
                  });
                }}
              >
                <option value="none">Select Type</option>
                <option value="bank">Bank Related</option>
                <option value="cash">Cash Related</option>
              </select>
            </div>

            <div className="col-md-2">
              <label className="form-label">DR/CR</label>
              <select
                className="form-select"
                value={form.cal_drcr}
                onChange={(e) =>
                  setForm({ ...form, cal_drcr: e.target.value })
                }
              >
                <option value="DR">DR</option>
                <option value="CR">CR</option>
              </select>
            </div>

            <div className="col-md-2">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.cal_active}
                onChange={(e) =>
                  setForm({ ...form, cal_active: Number(e.target.value) })
                }
              >
                <option value={1}>Active</option>
                <option value={0}>Inactive</option>
              </select>
            </div>

            <div className="col-md-12 text-end">
              <button
                className="btn btn-primary px-4 rounded-pill fw-semibold"
                type="submit"
                disabled={!isUniqueName}
              >
                {editing ? 'Update Ledger' : '+ Add Ledger'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ✅ Ledger Table Section */}
      <div className="card mt-5 shadow-lg">
        <div className="card-header bg-secondary text-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0 bi bi-wallet2 me-1"> Ledger List</h5>
          <div className="d-flex align-items-center gap-2">
            {/* ✅ Enhanced Search Bar with User-Friendly Filters */}
            <div className="position-relative">
              <div className="input-group input-group-sm" style={{ width: "300px" }}>
                <span className="input-group-text bg-light border-end-0">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search ledgers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    className="btn btn-outline-secondary border-start-0"
                    type="button"
                    onClick={() => setSearchTerm("")}
                  >
                    <i className="bi bi-x"></i>
                  </button>
                )}
                <button
                  className="btn btn-outline-black bg-info"
                  type="button"
                  onClick={() => setShowSearchPanel(!showSearchPanel)}
                  title="Advanced Search"
                >
                  <i className="bi bi-funnel"></i>
                </button>
              </div>

              {/* Advanced Search Panel */}
              {showSearchPanel && (
                <div className="position-absolute bg-white border rounded shadow-lg p-3 mt-1"
                  style={{ width: "300px", zIndex: 1050, right: 0 }}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="mb-0 text-primary">
                      <i className="bi bi-funnel-fill me-2"></i>
                      Advanced Search
                    </h6>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setShowSearchPanel(false)}
                    ></button>
                  </div>

                  <div className="row g-2">
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Head</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by head..."
                        value={searchFilters.head}
                        onChange={(e) => handleSearchFilterChange('head', e.target.value)}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">Code</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by code..."
                        value={searchFilters.code}
                        onChange={(e) => handleSearchFilterChange('code', e.target.value)}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by name..."
                        value={searchFilters.name}
                        onChange={(e) => handleSearchFilterChange('name', e.target.value)}
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">Account Type</label>
                      <select
                        className="form-select form-select-sm"
                        value={searchFilters.accountType}
                        onChange={(e) => handleSearchFilterChange('accountType', e.target.value)}
                      >
                        <option value="all">All Types</option>
                        <option value="bank">Bank</option>
                        <option value="cash">Cash</option>
                        <option value="none">None</option>
                      </select>
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">DR/CR</label>
                      <select
                        className="form-select form-select-sm"
                        value={searchFilters.drcr}
                        onChange={(e) => handleSearchFilterChange('drcr', e.target.value)}
                      >
                        <option value="all">All</option>
                        <option value="DR">DR</option>
                        <option value="CR">CR</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">Status</label>
                      <select
                        className="form-select form-select-sm"
                        value={searchFilters.status}
                        onChange={(e) => handleSearchFilterChange('status', e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>

                    <div className="col-12 mt-3">
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-primary btn-sm flex-fill"
                          onClick={applySearchFilters}
                        >
                          <i className="bi bi-search me-1"></i>
                          Apply Filters
                        </button>
                        <button
                          className="btn btn-outline-secondary btn-sm"
                          onClick={clearSearchFilters}
                        >
                          <i className="bi bi-x-circle me-1"></i>
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 🔹 Clear All Filters Button */}
            {hasActiveFilters && (
              <button
                className="btn btn-warning btn-sm"
                onClick={clearAllFilters}
                title="Clear all filters and search"
              >
                <i className="bi bi-funnel"></i> Clear All
              </button>
            )}

            {/* ✅ Column Filter Dropdown */}
            <div className="position-relative">
              <button
                className="btn btn-warning btn-sm"
                onClick={() => setShowColumnFilter(!showColumnFilter)}
              >
                <i className="bi bi-columns"></i> Columns
              </button>
              {showColumnFilter && (
                <div
                  className="position-absolute bg-white text-black border rounded p-2 shadow"
                  style={{ right: 0, top: "110%", zIndex: 10, width: "150%" }}
                >
                  {Object.keys(visibleColumns).map((col) => (
                    <div className="form-check" key={col}>
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={visibleColumns[col]}
                        onChange={() => toggleColumn(col)}
                        id={`col-${col}`}
                      />
                      <label
                        className="form-check-label text-capitalize text-black"
                        htmlFor={`col-${col}`}
                      >
                        {col.replace("accountType", "Account Type")}
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 🔹 UPDATED: Download Button with Modal */}
            <button
              onClick={handleDownloadClick}
              className="btn btn-danger btn-sm"
              disabled={isDownloading}
            >
              <i className="bi bi-download"></i>
              {isDownloading ? ' Downloading...' : ' Download'}
            </button>
            <label className="btn btn-success btn-sm mb-0 text-black">
              <i className="bi bi-upload"></i> Import Excel
              <input type="file" accept=".xlsx, .xls" hidden onChange={handleImport} />
            </label>
          </div>
        </div>

        {/* ✅ Search and Filter Results Info */}
        {(searchTerm || hasActiveFilters) && (
          <div className="card-body py-2 border-bottom">
            <div className="text-muted small">
              Showing {filteredLedgers.length} of {ledgers.length} ledgers
              {filteredLedgers.length === 0 && (
                <span className="ms-2">- No matching ledgers found</span>
              )}
              {searchTerm && (
                <span className="ms-3 text-danger fw-bold">
                  <i className="bi bi-search"></i> Search: "{searchTerm}"
                </span>
              )}
              {hasActiveSearchFilters && (
                <span className="ms-3 text-primary">
                  <i className="bi bi-funnel-fill"></i> Advanced filters applied
                </span>
              )}
              {Object.values(columnFilters).some(filters => filters.length > 0) && (
                <span className="ms-2 text-warning">
                  <i className="bi bi-filter-circle-fill"></i> Column filters applied
                </span>
              )}
            </div>
          </div>
        )}

        {/* ✅ Table with Excel-like Filters */}
        <div className="card-body table-responsive">
          <table className="table table-striped table-hover table-bordered align-middle">
            <thead className="table-dark text-center">
              <tr>
                <th>Sr.No.</th>
                {visibleColumns.head && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Head</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_name' ? null : 'cah_name')}
                          title="Filter Head"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_name' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Head</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cah_name')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cah_name.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cah_name')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cah_name').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cah_name.includes(value)}
                                  onChange={() => toggleFilter('cah_name', value)}
                                  id={`head-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`head-${value}`}>
                                  {value}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.code && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Code</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cal_code' ? null : 'cal_code')}
                          title="Filter Code"
                        >
                          <i className={`bi bi-funnel${columnFilters.cal_code.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cal_code' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Code</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cal_code')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cal_code.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cal_code')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cal_code').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cal_code.includes(value)}
                                  onChange={() => toggleFilter('cal_code', value)}
                                  id={`code-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`code-${value}`}>
                                  {value}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.name && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Name</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cal_name' ? null : 'cal_name')}
                          title="Filter Name"
                        >
                          <i className={`bi bi-funnel${columnFilters.cal_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cal_name' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Name</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cal_name')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cal_name.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cal_name')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cal_name').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cal_name.includes(value)}
                                  onChange={() => toggleFilter('cal_name', value)}
                                  id={`name-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`name-${value}`}>
                                  {value}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.accountType && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Account Type</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'accountType' ? null : 'accountType')}
                          title="Filter Account Type"
                        >
                          <i className={`bi bi-funnel${columnFilters.accountType.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'accountType' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '150px' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Type</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('accountType')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.accountType.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('accountType')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('accountType').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.accountType.includes(value)}
                                  onChange={() => toggleFilter('accountType', value)}
                                  id={`type-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`type-${value}`}>
                                  {value || '(None)'}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.drcr && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>DR/CR</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cal_drcr' ? null : 'cal_drcr')}
                          title="Filter DR/CR"
                        >
                          <i className={`bi bi-funnel${columnFilters.cal_drcr.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cal_drcr' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '120px' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter DR/CR</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cal_drcr')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cal_drcr.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cal_drcr')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cal_drcr').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cal_drcr.includes(value)}
                                  onChange={() => toggleFilter('cal_drcr', value)}
                                  id={`drcr-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`drcr-${value}`}>
                                  {value}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.status && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Status</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cal_active' ? null : 'cal_active')}
                          title="Filter Status"
                        >
                          <i className={`bi bi-funnel${columnFilters.cal_active.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cal_active' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '150px' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Status</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cal_active')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cal_active.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cal_active')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="form-check">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={columnFilters.cal_active.includes("Active")}
                                onChange={() => toggleFilter('cal_active', "Active")}
                                id="status-active"
                              />
                              <label className="form-check-label small text-black" htmlFor="status-active">
                                Active
                              </label>
                            </div>
                            <div className="form-check">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={columnFilters.cal_active.includes("Inactive")}
                                onChange={() => toggleFilter('cal_active', "Inactive")}
                                id="status-inactive"
                              />
                              <label className="form-check-label small text-black" htmlFor="status-inactive">
                                Inactive
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.actions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody className="text-center">
              {currentRecords.map((l, i) => (
                <tr key={l.cal_id}>
                  <td>{indexOfFirstRecord + i + 1}</td>
                  {visibleColumns.head && (
                    <td>
                      {l.cah_name} ({l.cat_name})
                    </td>
                  )}
                  {visibleColumns.code && <td>{l.cal_code}</td>}
                  {visibleColumns.name && <td>{l.cal_name}</td>}
                  {visibleColumns.accountType && (
                    <td>
                      {l.cal_isbank ? "Bank" : l.cal_iscash ? "Cash" : ""}
                    </td>
                  )}
                  {visibleColumns.drcr && <td>{l.cal_drcr}</td>}
                  {visibleColumns.status && (
                    <td>
                      <span
                        className={`badge ${l.cal_active ? "bg-success" : "bg-danger"
                          }`}
                      >
                        {l.cal_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}
                  {visibleColumns.actions && (
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          className="btn btn-sm btn-outline-primary rounded-pill"
                          onClick={() => edit(l)}
                        >
                          <i className="bi bi-pencil-square"></i> Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger rounded-pill"
                          onClick={() => remove(l.cal_id)}
                        >
                          <i className="bi bi-trash"></i> Delete
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {filteredLedgers.length === 0 && (
                <tr>
                  <td colSpan="11" className="text-muted">
                    {searchTerm || hasActiveFilters ? "No matching ledgers found." : "No ledgers found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ✅ Enhanced Pagination - Centered */}
        {filteredLedgers.length > recordsPerPage && (
          <div className="card-footer">
            <div className="d-flex justify-content-between align-items-center">
              <div className="text-muted small">
                Showing {indexOfFirstRecord + 1} to {Math.min(indexOfLastRecord, filteredLedgers.length)} of {filteredLedgers.length} entries
              </div>

              {/* Centered Pagination Controls */}
              <div className="d-flex justify-content-center flex-grow-1">
                <nav>
                  <ul className="pagination pagination-sm mb-0">
                    {/* Previous Group Button */}
                    {currentPageGroup > 1 && (
                      <li className="page-item">
                        <button className="page-link" onClick={goToPrevGroup} title="Previous Group">
                          <i className="bi bi-chevron-double-left"></i>
                        </button>
                      </li>
                    )}

                    {/* Previous Page Button */}
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => goToPage(currentPage - 1)}>
                        Previous
                      </button>
                    </li>

                    {/* Page Numbers */}
                    {pageNumbers.map(page => (
                      <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => goToPage(page)}>
                          {page}
                        </button>
                      </li>
                    ))}

                    {/* Next Page Button */}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => goToPage(currentPage + 1)}>
                        Next
                      </button>
                    </li>

                    {/* Next Group Button */}
                    {currentPageGroup < Math.ceil(totalPages / pagesPerGroup) && (
                      <li className="page-item">
                        <button className="page-link" onClick={goToNextGroup} title="Next Group">
                          <i className="bi bi-chevron-double-right"></i>
                        </button>
                      </li>
                    )}
                  </ul>
                </nav>
              </div>

              {/* Empty div to balance the layout */}
              <div style={{ width: '150px' }}></div>
            </div>
          </div>
        )}
      </div>

      {/* 🔹 UPDATED: Download Modal with Dropdown */}
      {showDownloadModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">
                  <i className="bi bi-download me-2"></i>
                  Download Options
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowDownloadModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-4">
                  <h6 className="fw-bold mb-3">Select Columns to Download:</h6>

                  {/* Dropdown with checkboxes */}
                  <div className="position-relative">
                    <button
                      className="btn btn-outline-secondary w-100 text-start d-flex justify-content-between align-items-center"
                      onClick={() => setShowColumnDropdown(!showColumnDropdown)}
                      type="button"
                    >
                      <span>
                        {Object.values(selectedColumns).filter(Boolean).length === 6
                          ? 'All Columns Selected'
                          : Object.values(selectedColumns).filter(Boolean).length === 0
                            ? 'No Columns Selected'
                            : `${Object.values(selectedColumns).filter(Boolean).length} Column(s) Selected`}
                      </span>
                      <i className={`bi bi-chevron-${showColumnDropdown ? 'up' : 'down'}`}></i>
                    </button>

                    {showColumnDropdown && (
                      <div
                        className="position-absolute w-100 border rounded shadow-lg bg-white mt-1"
                        style={{ zIndex: 1050, maxHeight: '300px', overflowY: 'auto' }}
                      >
                        <div className="p-3">
                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.head}
                              onChange={() => handleColumnToggle('head')}
                              id="dropdown-head"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-head">
                              <i className="bi bi-diagram-3 me-2 text-primary"></i> Head
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.code}
                              onChange={() => handleColumnToggle('code')}
                              id="dropdown-code"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-code">
                              <i className="bi bi-hash me-2 text-success"></i> Code
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.name}
                              onChange={() => handleColumnToggle('name')}
                              id="dropdown-name"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-name">
                              <i className="bi bi-tag me-2 text-info"></i> Name
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.accountType}
                              onChange={() => handleColumnToggle('accountType')}
                              id="dropdown-accountType"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-accountType">
                              <i className="bi bi-wallet2 me-2 text-warning"></i> Account Type
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.drcr}
                              onChange={() => handleColumnToggle('drcr')}
                              id="dropdown-drcr"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-drcr">
                              <i className="bi bi-arrow-left-right me-2 text-danger"></i> DR/CR
                            </label>
                          </div>

                          <div className="form-check mb-3">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.status}
                              onChange={() => handleColumnToggle('status')}
                              id="dropdown-status"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-status">
                              <i className="bi bi-toggle-on me-2 text-success"></i> Status
                            </label>
                          </div>

                          <div className="border-top pt-2 d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary flex-fill"
                              onClick={() => {
                                selectAllColumns();
                                setShowColumnDropdown(false);
                              }}
                              type="button"
                            >
                              <i className="bi bi-check-all me-1"></i> Select All
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary flex-fill"
                              onClick={() => {
                                deselectAllColumns();
                                setShowColumnDropdown(false);
                              }}
                              type="button"
                            >
                              <i className="bi bi-x-circle me-1"></i> Clear All
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <small className="text-muted d-block mt-2">
                    <i className="bi bi-info-circle me-1"></i>
                    Click to open dropdown and select columns
                  </small>
                </div>

                <div className="mb-3">
                  <h6 className="fw-bold mb-3">Choose Format:</h6>
                  <div className="d-flex gap-3">
                    <button
                      className="btn btn-danger flex-fill"
                      onClick={() => handleDownload('pdf')}
                      disabled={Object.values(selectedColumns).filter(Boolean).length === 0 || isDownloading}
                    >
                      <i className="bi bi-file-pdf me-2"></i>
                      {isDownloading ? 'Generating PDF...' : 'Download PDF'}
                    </button>
                    <button
                      className="btn btn-success flex-fill"
                      onClick={() => handleDownload('excel')}
                      disabled={Object.values(selectedColumns).filter(Boolean).length === 0 || isDownloading}
                    >
                      <i className="bi bi-file-excel me-2"></i>
                      {isDownloading ? 'Generating Excel...' : 'Download Excel'}
                    </button>
                  </div>
                </div>

                <div className="alert alert-info small mb-0">
                  <i className="bi bi-info-circle me-2"></i>
                  Selected {Object.values(selectedColumns).filter(Boolean).length} column(s) for download.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}