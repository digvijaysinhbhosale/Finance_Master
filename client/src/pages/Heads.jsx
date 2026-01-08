import React, { useEffect, useState, useRef } from 'react';
import API from '../api';
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from 'xlsx';
import Select from 'react-select';
import './Heads.css';
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export default function Heads() {
  const [isUniqueCode, setIsUniqueCode] = useState(true);
  const [isUniqueName, setIsUniqueName] = useState(true);
  const [heads, setHeads] = useState([]);
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState({
    cah_catid: '',
    cah_code: '',
    cah_name: '',
    cah_description: '',
    cah_active: 1,
    cah_pcaid: null,
    cah_groupby: 0,
    cah_prefix: '',
    cah_startno: 1,
    cah_nowidth: 1,
  });
  const [editing, setEditing] = useState(null);

  // 🔹 Enhanced Search state with user-friendly filters
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    category: "",
    code: "",
    name: "",
    parent: "",
    description: "",
    prefix: "",
    status: "all", // all, active, inactive
  });

  // 🔹 Column Filter and Search States
  const [visibleColumns, setVisibleColumns] = useState({
    cat_name: true,
    cah_code: true,
    cah_name: true,
    parent_name: true,
    cah_description: true,
    cah_prefix: true,
    cah_active: true,
  });
  const [showColumnFilter, setShowColumnFilter] = useState(false);

  // 🔹 Excel-like column filter states
  const [columnFilters, setColumnFilters] = useState({
    cat_name: [],
    cah_code: [],
    cah_name: [],
    parent_name: [],
    cah_description: [],
    cah_prefix: [],
    cah_active: []
  });
  const [activeFilter, setActiveFilter] = useState(null);

  // 🔹 UPDATED: Download modal state with dropdown
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState({
    cat_name: true,
    cah_code: true,
    cah_name: true,
    parent_name: true,
    cah_description: true,
    cah_prefix: true,
    cah_active: true,
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);

  // ✅ Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 5;
  const pagesPerGroup = 10; // Display 10 pages at a time

  // 🔹 Parent Head Search State
  const [parentHeadInput, setParentHeadInput] = useState('');

  // 🔹 NEW: Download loading state
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');

  const load = async () => {
    try {
      const [{ data: headData }, { data: catData }] = await Promise.all([
        API.get('/cahs'),
        API.get('/cats'),
      ]);

      // Sort heads by ID in descending order (newest first)
      const sortedHeads = headData.sort((a, b) => b.cah_id - a.cah_id);

      setHeads(sortedHeads);
      setCats(catData);
    } catch (err) {
      alert('Failed to load data.');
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

    if (searchFilters.category) {
      searchQuery += `category:${searchFilters.category} `;
    }
    if (searchFilters.code) {
      searchQuery += `code:${searchFilters.code} `;
    }
    if (searchFilters.name) {
      searchQuery += `name:${searchFilters.name} `;
    }
    if (searchFilters.parent) {
      searchQuery += `parent:${searchFilters.parent} `;
    }
    if (searchFilters.description) {
      searchQuery += `description:${searchFilters.description} `;
    }
    if (searchFilters.prefix) {
      searchQuery += `prefix:${searchFilters.prefix} `;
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
      category: "",
      code: "",
      name: "",
      parent: "",
      description: "",
      prefix: "",
      status: "all"
    });
    setSearchTerm("");
  };

  // 🔹 NEW: Check if any search filters are active
  const hasActiveSearchFilters = Object.values(searchFilters).some(value =>
    value !== "" && value !== "all"
  );

  // Handle show/hide column
  const toggleColumn = (col) => {
    setVisibleColumns({
      ...visibleColumns,
      [col]: !visibleColumns[col],
    });
  };

  // 🔹 Get unique values for each column for filter options
  const getColumnValues = (column) => {
    const values = heads.map(h => h[column]).filter(Boolean);
    return [...new Set(values)].sort();
  };

  // 🔹 NEW: Select all values for a column
  const selectAllColumn = (column) => {
    const allValues = getColumnValues(column);
    setColumnFilters(prev => ({
      ...prev,
      [column]: allValues
    }));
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
      cat_name: [],
      cah_code: [],
      cah_name: [],
      parent_name: [],
      cah_description: [],
      cah_prefix: [],
      cah_active: []
    });
    clearSearchFilters();
  };

  // 🔹 UPDATED: Filtered heads based on user-friendly search filters AND column filters
  const filteredHeads = heads.filter((h) => {
    // Apply user-friendly search filters
    if (hasActiveSearchFilters || searchTerm) {
      let matchesSearch = true;

      // Check category filter
      if (searchFilters.category && matchesSearch) {
        matchesSearch = h.cat_name?.toLowerCase().includes(searchFilters.category.toLowerCase());
      }

      // Check code filter
      if (searchFilters.code && matchesSearch) {
        matchesSearch = h.cah_code?.toLowerCase().includes(searchFilters.code.toLowerCase());
      }

      // Check name filter
      if (searchFilters.name && matchesSearch) {
        matchesSearch = h.cah_name?.toLowerCase().includes(searchFilters.name.toLowerCase());
      }

      // Check parent filter
      if (searchFilters.parent && matchesSearch) {
        matchesSearch = h.parent_name?.toLowerCase().includes(searchFilters.parent.toLowerCase());
      }

      // Check description filter
      if (searchFilters.description && matchesSearch) {
        matchesSearch = h.cah_description?.toLowerCase().includes(searchFilters.description.toLowerCase());
      }

      // Check prefix filter
      if (searchFilters.prefix && matchesSearch) {
        matchesSearch = h.cah_prefix?.toLowerCase().includes(searchFilters.prefix.toLowerCase());
      }

      // Check status filter
      if (searchFilters.status !== "all" && matchesSearch) {
        matchesSearch = h.cah_active === (searchFilters.status === "active" ? 1 : 0);
      }

      // Fallback to original search term if no filters but search term exists
      if (!hasActiveSearchFilters && searchTerm && matchesSearch) {
        const searchLower = searchTerm.toLowerCase();
        matchesSearch =
          h.cat_name?.toLowerCase().includes(searchLower) ||
          h.cah_code?.toLowerCase().includes(searchLower) ||
          h.cah_name?.toLowerCase().includes(searchLower) ||
          h.parent_name?.toLowerCase().includes(searchLower) ||
          h.cah_description?.toLowerCase().includes(searchLower) ||
          h.cah_prefix?.toLowerCase().includes(searchLower) ||
          (h.cah_active ? "active" : "inactive")?.includes(searchLower);
      }

      if (!matchesSearch) return false;
    }

    // Apply column filters
    for (const [column, filters] of Object.entries(columnFilters)) {
      if (filters.length > 0) {
        const cellValue = h[column];
        if (!filters.includes(cellValue)) return false;
      }
    }

    return true;
  });

  // 🔹 Check if any filters are active
  const hasActiveFilters = Object.values(columnFilters).some(filters => filters.length > 0) ||
    hasActiveSearchFilters ||
    searchTerm;

  // ✅ Reset pagination when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, columnFilters, searchFilters]);

  // ✅ Pagination calculations
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredHeads.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(filteredHeads.length / recordsPerPage);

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

  // 🔹 VALIDATION: Check if form has duplicate code or name
  const validateForm = () => {
    const code = form.cah_code.toUpperCase().trim();
    const name = form.cah_name.trim().toLowerCase();

    // During editing, exclude the current record from validation
    const otherHeads = editing ? heads.filter(h => h.cah_id !== editing.cah_id) : heads;

    const isCodeDuplicate = otherHeads.some(h =>
      h.cah_code.toUpperCase() === code
    );

    const isNameDuplicate = otherHeads.some(h =>
      h.cah_name.trim().toLowerCase() === name
    );

    return {
      isCodeDuplicate,
      isNameDuplicate,
      isValid: !isCodeDuplicate && !isNameDuplicate
    };
  };

  const submit = async (e) => {
    e.preventDefault();

    // Validate duplicate code and name
    const validation = validateForm();

    if (validation.isCodeDuplicate) {
      alert('This code already exists. Please enter a unique code.');
      return;
    }

    if (validation.isNameDuplicate) {
      alert('This name already exists. Please enter a unique name.');
      return;
    }

    try {
      if (editing) {
        await API.put(`/cahs/${editing.cah_id}`, form);
        alert('Head updated successfully!');
        setEditing(null);
        await load(); // Reload to get updated data
      } else {
        const response = await API.post('/cahs', form);
        alert('Head added successfully!');

        // Immediately add the new head to the top of the list
        const newHead = response.data;
        setHeads(prevHeads => [newHead, ...prevHeads]);
      }

      // Reset form
      setForm({
        cah_catid: '',
        cah_code: '',
        cah_name: '',
        cah_description: '',
        cah_active: 1,
        cah_pcaid: null,
        cah_groupby: 0,
        cah_prefix: '',
        cah_startno: 1,
        cah_nowidth: 1,
      });

      // Only reload if editing, otherwise we've already updated the state
      if (editing) {
        await load();
      }
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  const edit = (h) => {
    setEditing(h);
    setForm({
      cah_catid: h.cah_catid,
      cah_code: h.cah_code,
      cah_name: h.cah_name,
      cah_description: h.cah_description,
      cah_active: h.cah_active,
      cah_pcaid: h.cah_pcaid,
      cah_groupby: h.cah_groupby,
      cah_prefix: h.cah_prefix,
      cah_startno: h.cah_startno,
      cah_nowidth: h.cah_nowidth,
    });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete head?')) return;
    try {
      await API.delete(`/cahs/${id}`);
      alert('Head deleted successfully!');
      await load();
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  // Code Preview logic
  const getCodePreview = () => {
    const { cah_prefix, cah_startno, cah_nowidth } = form;
    if (!cah_prefix) return '-';
    const paddedNumber = String(cah_startno).padStart(cah_nowidth, '0');
    return `${cah_prefix}${paddedNumber}`;
  };

  // Real-time validation for code
  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase();
    if (/^[A-Z0-9]*$/.test(value)) {
      setForm({ ...form, cah_code: value });

      // Real-time validation for code
      const otherHeads = editing ? heads.filter(h => h.cah_id !== editing.cah_id) : heads;
      const isDuplicate = otherHeads.some(h =>
        h.cah_code.toUpperCase() === value.trim()
      );
      setIsUniqueCode(!isDuplicate);
    }
  };

  // Real-time validation for name
  const handleNameChange = (e) => {
    const value = e.target.value;
    // Allow only letters and spaces
    if (/^[A-Za-z\s]*$/.test(value)) {
      setForm({ ...form, cah_name: value });

      // Real-time validation for name
      const otherHeads = editing ? heads.filter(h => h.cah_id !== editing.cah_id) : heads;
      const isDuplicate = otherHeads.some(h =>
        h.cah_name.trim().toLowerCase() === value.trim().toLowerCase()
      );
      setIsUniqueName(!isDuplicate);
    }
  };

  // Category select
  const handleCategorySelect = (selected) => {
    setForm({
      ...form,
      cah_catid: selected ? selected.value : '',
    });
  };

  // 🔹 UPDATED: Download modal handlers with dropdown
  const handleDownloadClick = () => {
    // Initialize selected columns with current visible columns
    setSelectedColumns({
      cat_name: visibleColumns.cat_name,
      cah_code: visibleColumns.cah_code,
      cah_name: visibleColumns.cah_name,
      parent_name: visibleColumns.parent_name,
      cah_description: visibleColumns.cah_description,
      cah_prefix: visibleColumns.cah_prefix,
      cah_active: visibleColumns.cah_active,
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
      cat_name: true,
      cah_code: true,
      cah_name: true,
      parent_name: true,
      cah_description: true,
      cah_prefix: true,
      cah_active: true,
    });
  };

  const deselectAllColumns = () => {
    setSelectedColumns({
      cat_name: false,
      cah_code: false,
      cah_name: false,
      parent_name: false,
      cah_description: false,
      cah_prefix: false,
      cah_active: false,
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
      const dataToDownload = searchTerm || hasActiveFilters ? filteredHeads : heads;

      // Simulate some delay to show loading state (optional)
      await new Promise(resolve => setTimeout(resolve, 500));

      if (format === 'pdf') {
        setDownloadProgress('Generating PDF document...');

        const doc = new jsPDF();

        // Add title
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text(
          "Heads List",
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
        const columnKeys = ["srNo"];

        if (selectedColumns.cat_name) {
          headers.push("Category");
          columnKeys.push("cat_name");
        }
        if (selectedColumns.cah_code) {
          headers.push("Code");
          columnKeys.push("cah_code");
        }
        if (selectedColumns.cah_name) {
          headers.push("Name");
          columnKeys.push("cah_name");
        }
        if (selectedColumns.parent_name) {
          headers.push("Parent");
          columnKeys.push("parent_name");
        }
        if (selectedColumns.cah_description) {
          headers.push("Description");
          columnKeys.push("cah_description");
        }
        if (selectedColumns.cah_prefix) {
          headers.push("Prefix");
          columnKeys.push("cah_prefix");
        }
        if (selectedColumns.cah_active) {
          headers.push("Status");
          columnKeys.push("cah_active");
        }

        setDownloadProgress('Adding table data to PDF...');

        autoTable(doc, {
          head: [headers],
          body: dataToDownload.map((h, i) => {
            const row = [i + 1];
            if (selectedColumns.cat_name) row.push(h.cat_name);
            if (selectedColumns.cah_code) row.push(h.cah_code);
            if (selectedColumns.cah_name) row.push(h.cah_name);
            if (selectedColumns.parent_name) row.push(h.parent_name || "-");
            if (selectedColumns.cah_description) row.push(h.cah_description);
            if (selectedColumns.cah_prefix) row.push(h.cah_prefix);
            if (selectedColumns.cah_active) row.push(h.cah_active ? "Active" : "Inactive");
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

        doc.save("Heads_List.pdf");
        setDownloadProgress('PDF download completed!');

      } else if (format === 'excel') {
        try {
          setDownloadProgress('Creating Excel workbook...');

          // Create a new workbook
          const workbook = new ExcelJS.Workbook();
          const worksheet = workbook.addWorksheet('Heads List');

          // Add title row
          const titleRow = worksheet.getRow(1);
          titleRow.getCell(1).value = 'Heads List';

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
          if (selectedColumns.cat_name) headers.push('Category');
          if (selectedColumns.cah_code) headers.push('Code');
          if (selectedColumns.cah_name) headers.push('Name');
          if (selectedColumns.parent_name) headers.push('Parent');
          if (selectedColumns.cah_description) headers.push('Description');
          if (selectedColumns.cah_prefix) headers.push('Prefix');
          if (selectedColumns.cah_active) headers.push('Status');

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
          dataToDownload.forEach((head, index) => {
            const row = worksheet.getRow(currentRow);
            const isEvenRow = (currentRow % 2) === 0;

            const rowData = [index + 1];
            if (selectedColumns.cat_name) rowData.push(head.cat_name);
            if (selectedColumns.cah_code) rowData.push(head.cah_code);
            if (selectedColumns.cah_name) rowData.push(head.cah_name);
            if (selectedColumns.parent_name) rowData.push(head.parent_name || '-');
            if (selectedColumns.cah_description) rowData.push(head.cah_description);
            if (selectedColumns.cah_prefix) rowData.push(head.cah_prefix);
            if (selectedColumns.cah_active) rowData.push(head.cah_active ? 'Active' : 'Inactive');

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

              // Center align for first column (Sr.No) and status column
              if (colIndex === 0 || (selectedColumns.cah_active && colIndex === headers.length - 1 && headers[headers.length - 1] === 'Status')) {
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
              if (selectedColumns.cah_active && colIndex === headers.length - 1 && headers[headers.length - 1] === 'Status') {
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
          if (selectedColumns.cat_name) columnWidths.push({ width: 20 });
          if (selectedColumns.cah_code) columnWidths.push({ width: 15 });
          if (selectedColumns.cah_name) columnWidths.push({ width: 25 });
          if (selectedColumns.parent_name) columnWidths.push({ width: 20 });
          if (selectedColumns.cah_description) columnWidths.push({ width: 30 });
          if (selectedColumns.cah_prefix) columnWidths.push({ width: 12 });
          if (selectedColumns.cah_active) columnWidths.push({ width: 12 });

          worksheet.columns = columnWidths;

          setDownloadProgress('Generating Excel file...');

          // Generate Excel file
          const buffer = await workbook.xlsx.writeBuffer();
          const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          });

          setDownloadProgress('Finalizing download...');
          await new Promise(resolve => setTimeout(resolve, 300));

          saveAs(blob, 'Heads_List.xlsx');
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

  // Excel Import
  const handleImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Reset file input
    event.target.value = '';

    // Validate file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];

    if (!validTypes.includes(file.type)) {
      alert('Please select a valid Excel file (.xlsx or .xls)');
      return;
    }

    // Validate file size (e.g., 5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size should be less than 5MB');
      return;
    }

    try {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });

          // Check if workbook has sheets
          if (workbook.SheetNames.length === 0) {
            throw new Error('Excel file has no sheets');
          }

          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(sheet);

          if (jsonData.length === 0) {
            alert("No data found in Excel file!");
            return;
          }

          let importedCount = 0;
          let errorCount = 0;
          const errors = [];

          for (let [index, row] of jsonData.entries()) {
            try {
              // Find category ID
              const category = cats.find(c => c.cat_name === row.Category);
              if (!category) {
                errors.push(`Row ${index + 2}: Category "${row.Category}" not found`);
                errorCount++;
                continue;
              }

              // Find parent head ID if provided
              let parentHeadId = null;
              if (row.Parent) {
                const parentHead = heads.find(h => h.cah_code === row.Parent || h.cah_name === row.Parent);
                if (!parentHead) {
                  errors.push(`Row ${index + 2}: Parent head "${row.Parent}" not found`);
                  errorCount++;
                  continue;
                }
                parentHeadId = parentHead.cah_id;
              }

              // Validate required fields
              if (!row.Code || !row.Name) {
                errors.push(`Row ${index + 2}: Code and Name are required`);
                errorCount++;
                continue;
              }

              // Check if code already exists
              const existingCode = heads.find(h => h.cah_code === row.Code);
              if (existingCode) {
                errors.push(`Row ${index + 2}: Code "${row.Code}" already exists`);
                errorCount++;
                continue;
              }

              // Check if name already exists
              const existingName = heads.find(h => h.cah_name === row.Name);
              if (existingName) {
                errors.push(`Row ${index + 2}: Name "${row.Name}" already exists`);
                errorCount++;
                continue;
              }

              // Import the head
              await API.post("/cahs", {
                cah_catid: category.cat_id,
                cah_code: row.Code.toString().trim(),
                cah_name: row.Name.toString().trim(),
                cah_description: (row.Description || "").toString().trim(),
                cah_active: row.Status?.toString().toLowerCase() === "active" ? 1 : 0,
                cah_prefix: (row.Prefix || "").toString().trim().toUpperCase(),
                cah_startno: row.StartNo ? Number(row.StartNo) : 1,
                cah_nowidth: row.Width ? Number(row.Width) : 1,
                cah_pcaid: parentHeadId,
              });

              importedCount++;
            } catch (err) {
              const errorMsg = `Row ${index + 2}: ${err.response?.data?.error || err.message}`;
              errors.push(errorMsg);
              errorCount++;
            }
          }

          // Reload data
          await load();

          // Show import results
          if (errorCount > 0) {
            const errorDetails = errors.slice(0, 5).join('\n'); // Show first 5 errors
            const moreMsg = errors.length > 5 ? `\n... and ${errors.length - 5} more errors` : '';
            alert(`Import completed with ${errorCount} error(s). ${importedCount} heads imported successfully.\n\nErrors:\n${errorDetails}${moreMsg}`);
          } else {
            alert(`Excel data imported successfully! ${importedCount} heads imported.`);
          }

        } catch (parseError) {
          console.error(parseError);
          alert('Failed to parse Excel file. Please check the file format.');
        }
      };

      reader.onerror = () => {
        alert("Failed to read the file. The file may be corrupted.");
      };

      reader.readAsArrayBuffer(file);

    } catch (err) {
      console.error(err);
      alert("Failed to import Excel file.");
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

      <div className="card shadow-lg border-0">
        <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <h3 className="mb-0 bi bi-diagram-3 me-1 fw-bold">
            {editing ? 'Edit Head' : ' Add New Head'}
          </h3>
        </div>
        <div className="card-body">
          <form onSubmit={submit} className="row g-3">
            {/* Category */}
            <div className="col-md-3">
              <label className="form-label">Category</label>
              <Select
                options={cats.map(c => ({ value: c.cat_id, label: `${c.cat_name} (${c.cat_code})` }))}
                value={cats.filter(c => c.cat_id === form.cah_catid).map(c => ({ value: c.cat_id, label: `${c.cat_name} (${c.cat_code})` }))[0] || null}
                onChange={handleCategorySelect}
                placeholder="Select Category..."
                isClearable
              />
            </div>

            <div className="col-md-2">
              <label className="form-label fw-semibold">Code *</label>
              <input
                className={`form-control  ${form.cah_code && (!/^[A-Z0-9]+$/.test(form.cah_code) || !isUniqueCode)
                  ? "is-invalid"
                  : ""
                  }`}
                placeholder="Enter Code"
                value={form.cah_code}
                onChange={handleCodeChange}
                required
              />
              {!isUniqueCode && (
                <small className="text-danger">
                  This code already exists. Please enter a unique one.
                </small>
              )}
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">Name *</label>
              <input
                className={`form-control ${form.cah_name && (!/^[A-Za-z\s]+$/.test(form.cah_name) || !isUniqueName)
                  ? "is-invalid"
                  : ""
                  }`}
                placeholder="Enter Name"
                value={form.cah_name}
                onChange={handleNameChange}
                required
              />
              {form.cah_name && !/^[A-Za-z\s]+$/.test(form.cah_name) && (
                <small className="text-danger">Only letters are allowed.</small>
              )}
              {!isUniqueName && (
                <small className="text-danger">
                  This name already exists. Please enter a unique one.
                </small>
              )}
            </div>

            {/* Parent Head - UPDATED WITH SEARCH */}
            <div className="col-md-3">
              <label className="form-label">Parent Head</label>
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
                value={heads.filter(h => h.cah_id === form.cah_pcaid).map(h => ({
                  value: h.cah_id,
                  label: `${h.cah_name} (${h.cah_code})`
                }))[0] || null}
                onChange={(selected) => setForm({ ...form, cah_pcaid: selected ? selected.value : null })}
                onInputChange={setParentHeadInput}
                inputValue={parentHeadInput}
                placeholder="Search parent head..."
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

            {/* Description */}
            <div className="col-md-3">
              <label className="form-label">Description</label>
              <input
                className="form-control"
                placeholder="Enter Description"
                value={form.cah_description}
                onChange={(e) => setForm({ ...form, cah_description: e.target.value })}
              />
            </div>

            {/* Prefix */}
            <div className="col-md-2">
              <label className="form-label">Prefix *</label>
              <input
                className="form-control"
                required
                placeholder="Prefix"
                value={form.cah_prefix}
                onChange={(e) => setForm({ ...form, cah_prefix: e.target.value.toUpperCase() })}
              />
            </div>

            {/* Start No */}
            <div className="col-md-1">
              <label className="form-label">Start No</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={form.cah_startno}
                onChange={(e) => setForm({ ...form, cah_startno: Number(e.target.value) })}
              />
            </div>

            {/* Width */}
            <div className="col-md-2">
              <label className="form-label">Width Of No</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={form.cah_nowidth}
                onChange={(e) => setForm({ ...form, cah_nowidth: Number(e.target.value) })}
              />
            </div>

            {/* ✅ Code Preview */}
            <div className="col-md-2">
              <label className="form-label">Code Preview</label>
              <input
                type="text"
                className="form-control bg-secondary bg-opacity-50 fw-bold"
                value={getCodePreview()}
                readOnly
              />
            </div>

            {/* Status */}
            <div className="col-md-1">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.cah_active}
                onChange={(e) => setForm({ ...form, cah_active: Number(e.target.value) })}
              >
                <option value={1}>Active</option>
                <option value={0}>Inactive</option>
              </select>
            </div>

            <div className="col-md-12 text-end">
              <button
                className="btn btn-primary px-4 rounded-pill fw-semibold"
                type="submit"
                disabled={!isUniqueCode || !isUniqueName}
              >
                {editing ? 'Update Head' : '+ Add Head'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Table Section */}
      <div className="card mt-5 shadow-lg">
        <div className="card-header bg-secondary text-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0 bi bi-diagram-3 me-1"> Heads List</h5>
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
                  placeholder="Search heads..."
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
                      <label className="form-label small fw-semibold">Category</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by category..."
                        value={searchFilters.category}
                        onChange={(e) => handleSearchFilterChange('category', e.target.value)}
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

                    <div className="col-12">
                      <label className="form-label small fw-semibold">Parent</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by parent..."
                        value={searchFilters.parent}
                        onChange={(e) => handleSearchFilterChange('parent', e.target.value)}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">Description</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by description..."
                        value={searchFilters.description}
                        onChange={(e) => handleSearchFilterChange('description', e.target.value)}
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">Prefix</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Filter by prefix..."
                        value={searchFilters.prefix}
                        onChange={(e) => handleSearchFilterChange('prefix', e.target.value)}
                      />
                    </div>

                    <div className="col-6">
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
                        {col.replace("cah_", "").replace("_", " ")}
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
              Showing {filteredHeads.length} of {heads.length} heads
              {filteredHeads.length === 0 && (
                <span className="ms-2">- No matching heads found</span>
              )}
              {searchTerm && (
                <span className="ms-3 text-danger fw-bold">
                  <i className="bi bi-search "></i> Search: "{searchTerm}"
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
                {visibleColumns.cat_name && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Category</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cat_name' ? null : 'cat_name')}
                          title="Filter Category"
                        >
                          <i className={`bi bi-funnel${columnFilters.cat_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cat_name' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Category</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cat_name')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cat_name.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cat_name')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cat_name').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cat_name.includes(value)}
                                  onChange={() => toggleFilter('cat_name', value)}
                                  id={`cat-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`cat-${value}`}>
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
                {visibleColumns.cah_code && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Code</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_code' ? null : 'cah_code')}
                          title="Filter Code"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_code.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_code' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Code</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cah_code')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cah_code.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cah_code')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cah_code').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cah_code.includes(value)}
                                  onChange={() => toggleFilter('cah_code', value)}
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
                {visibleColumns.cah_name && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Name</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_name' ? null : 'cah_name')}
                          title="Filter Name"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_name' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Name</small>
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
                {visibleColumns.parent_name && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Parent</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'parent_name' ? null : 'parent_name')}
                          title="Filter Parent"
                        >
                          <i className={`bi bi-funnel${columnFilters.parent_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'parent_name' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Parent</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('parent_name')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.parent_name.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('parent_name')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('parent_name').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.parent_name.includes(value)}
                                  onChange={() => toggleFilter('parent_name', value)}
                                  id={`parent-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`parent-${value}`}>
                                  {value || '(Empty)'}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.cah_description && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Description</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_description' ? null : 'cah_description')}
                          title="Filter Description"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_description.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_description' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Description</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cah_description')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cah_description.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cah_description')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cah_description').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cah_description.includes(value)}
                                  onChange={() => toggleFilter('cah_description', value)}
                                  id={`desc-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`desc-${value}`}>
                                  {value || '(Empty)'}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </th>
                )}
                {visibleColumns.cah_prefix && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Prefix</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_prefix' ? null : 'cah_prefix')}
                          title="Filter Prefix"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_prefix.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_prefix' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Prefix</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cah_prefix')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cah_prefix.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cah_prefix')}
                                    title="Clear Filter"
                                  >
                                    <i className="bi bi-x-circle"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                            {getColumnValues('cah_prefix').map(value => (
                              <div key={value} className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={columnFilters.cah_prefix.includes(value)}
                                  onChange={() => toggleFilter('cah_prefix', value)}
                                  id={`prefix-${value}`}
                                />
                                <label className="form-check-label small text-black" htmlFor={`prefix-${value}`}>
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
                {visibleColumns.cah_active && (
                  <th>
                    <div className="d-flex align-items-center justify-content-between">
                      <span>Status</span>
                      <div className="position-relative">
                        <button
                          className="btn btn-link btn-sm text-white p-0 ms-1"
                          onClick={() => setActiveFilter(activeFilter === 'cah_active' ? null : 'cah_active')}
                          title="Filter Status"
                        >
                          <i className={`bi bi-funnel${columnFilters.cah_active.length > 0 ? '-fill text-warning' : ''}`}></i>
                        </button>
                        {activeFilter === 'cah_active' && (
                          <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                            style={{ left: 0, top: '100%', zIndex: 20, minWidth: '150px' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <small className="fw-bold text-black">Filter Status</small>
                              <div>
                                <button
                                  className="btn btn-sm btn-outline-success py-0 me-1"
                                  onClick={() => selectAllColumn('cah_active')}
                                  title="Select All"
                                >
                                  <i className="bi bi-check-all"></i>
                                </button>
                                {columnFilters.cah_active.length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-danger py-0"
                                    onClick={() => clearColumnFilter('cah_active')}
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
                                checked={columnFilters.cah_active.includes(1)}
                                onChange={() => toggleFilter('cah_active', 1)}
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
                                checked={columnFilters.cah_active.includes(0)}
                                onChange={() => toggleFilter('cah_active', 0)}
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className="text-center">
              {currentRecords.map((h, i) => (
                <tr key={h.cah_id}>
                  <td>{indexOfFirstRecord + i + 1}</td>
                  {visibleColumns.cat_name && <td>{h.cat_name}</td>}
                  {visibleColumns.cah_code && <td>{h.cah_code}</td>}
                  {visibleColumns.cah_name && <td>{h.cah_name}</td>}
                  {visibleColumns.parent_name && <td>{h.parent_name || '-'}</td>}
                  {visibleColumns.cah_description && <td>{h.cah_description}</td>}
                  {visibleColumns.cah_prefix && <td>{h.cah_prefix}</td>}
                  {visibleColumns.cah_active && (
                    <td>
                      <span className={`badge ${h.cah_active ? 'bg-success' : 'bg-danger'}`}>
                        {h.cah_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  )}
                  <td>
                    <div className="d-flex justify-content-center gap-2">
                      <button
                        className="btn btn-sm btn-outline-primary rounded-pill"
                        onClick={() => edit(h)}
                      >
                        <i className="bi bi-pencil-square"></i> Edit
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() => remove(h.cah_id)}
                      >
                        <i className="bi bi-trash"></i> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredHeads.length === 0 && (
                <tr>
                  <td colSpan="11" className="text-muted">
                    {searchTerm || hasActiveFilters ? "No matching heads found." : "No heads found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ✅ Enhanced Pagination - Centered */}
        {filteredHeads.length > recordsPerPage && (
          <div className="card-footer">
            <div className="d-flex justify-content-between align-items-center">
              <div className="text-muted small">
                Showing {indexOfFirstRecord + 1} to {Math.min(indexOfLastRecord, filteredHeads.length)} of {filteredHeads.length} entries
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
                        {Object.values(selectedColumns).filter(Boolean).length === 7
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
                              checked={selectedColumns.cat_name}
                              onChange={() => handleColumnToggle('cat_name')}
                              id="dropdown-category"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-category">
                              <i className="bi bi-tags me-2 text-primary"></i> Category
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cah_code}
                              onChange={() => handleColumnToggle('cah_code')}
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
                              checked={selectedColumns.cah_name}
                              onChange={() => handleColumnToggle('cah_name')}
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
                              checked={selectedColumns.parent_name}
                              onChange={() => handleColumnToggle('parent_name')}
                              id="dropdown-parent"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-parent">
                              <i className="bi bi-diagram-3 me-2 text-warning"></i> Parent
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cah_description}
                              onChange={() => handleColumnToggle('cah_description')}
                              id="dropdown-description"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-description">
                              <i className="bi bi-text-left me-2 text-secondary"></i> Description
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cah_prefix}
                              onChange={() => handleColumnToggle('cah_prefix')}
                              id="dropdown-prefix"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-prefix">
                              <i className="bi bi-123 me-2 text-danger"></i> Prefix
                            </label>
                          </div>

                          <div className="form-check mb-3">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cah_active}
                              onChange={() => handleColumnToggle('cah_active')}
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