import React, { useEffect, useState } from "react";
import API from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export default function Categories() {
  const [cats, setCats] = useState([]);
  const [existingCodes, setExistingCodes] = useState([]);
  const [existingNames, setExistingNames] = useState([]);
  const [isUniqueCode, setIsUniqueCode] = useState(true);
  const [isUniqueName, setIsUniqueName] = useState(true);
  const [form, setForm] = useState({
    cat_code: "",
    cat_name: "",
    cat_description: "",
    cat_active: 1,
  });
  const [editing, setEditing] = useState(null);
  const [showColumnFilter, setShowColumnFilter] = useState(false);

  // ✅ Enhanced Search state with user-friendly filters
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    code: "",
    name: "",
    description: "",
    status: "all", // all, active, inactive
    hasDescription: "all" // all, with, without
  });

  // ✅ Columns visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    cat_code: true,
    cat_name: true,
    cat_description: true,
    cat_active: true,
    actions: true,
  });

  // 🔹 Excel-like column filter states
  const [columnFilters, setColumnFilters] = useState({
    cat_code: [],
    cat_name: [],
    cat_description: [],
    cat_active: []
  });
  const [activeFilter, setActiveFilter] = useState(null);

  // 🔹 Download modal state
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState({
    cat_code: true,
    cat_name: true,
    cat_description: true,
    cat_active: true,
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);

  // ✅ Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 5;
  const pagesPerGroup = 10;

  // 🔹 NEW: Download loading state
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');

  // 🔹 Load function with sorting
  const load = async () => {
    try {
      const { data } = await API.get("/cats");

      // Sort categories by ID in descending order (newest first)
      const sortedCats = data.sort((a, b) => b.cat_id - a.cat_id);

      setCats(sortedCats);

      // Extract existing codes and names for validation
      const codes = sortedCats.map(c => c.cat_code.toUpperCase());
      const names = sortedCats.map(c => c.cat_name.trim().toLowerCase());
      setExistingCodes(codes);
      setExistingNames(names);
    } catch (err) {
      alert("Failed to load categories.");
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

    if (searchFilters.code) {
      searchQuery += `code:${searchFilters.code} `;
    }
    if (searchFilters.name) {
      searchQuery += `name:${searchFilters.name} `;
    }
    if (searchFilters.description) {
      searchQuery += `desc:${searchFilters.description} `;
    }
    if (searchFilters.status !== "all") {
      searchQuery += `is:${searchFilters.status} `;
    }
    if (searchFilters.hasDescription !== "all") {
      searchQuery += searchFilters.hasDescription === "with" ? "has:description " : "no:description ";
    }

    setSearchTerm(searchQuery.trim());
    setShowSearchPanel(false);
  };

  // 🔹 NEW: Clear all search filters
  const clearSearchFilters = () => {
    setSearchFilters({
      code: "",
      name: "",
      description: "",
      status: "all",
      hasDescription: "all"
    });
    setSearchTerm("");
  };

  // 🔹 NEW: Check if any search filters are active
  const hasActiveSearchFilters = Object.values(searchFilters).some(value =>
    value !== "" && value !== "all"
  );

  // 🔹 Get unique values for each column for filter options
  const getColumnValues = (column) => {
    const values = cats.map(c => c[column]).filter(Boolean);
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
      cat_code: [],
      cat_name: [],
      cat_description: [],
      cat_active: []
    });
    clearSearchFilters();
  };

  // ✅ UPDATED: Filter categories based on search filters AND column filters
  const filteredCats = cats.filter((category) => {
    // Apply user-friendly search filters
    if (hasActiveSearchFilters || searchTerm) {
      let matchesSearch = true;

      // Check code filter
      if (searchFilters.code && matchesSearch) {
        matchesSearch = category.cat_code?.toLowerCase().includes(searchFilters.code.toLowerCase());
      }

      // Check name filter
      if (searchFilters.name && matchesSearch) {
        matchesSearch = category.cat_name?.toLowerCase().includes(searchFilters.name.toLowerCase());
      }

      // Check description filter
      if (searchFilters.description && matchesSearch) {
        matchesSearch = category.cat_description?.toLowerCase().includes(searchFilters.description.toLowerCase());
      }

      // Check status filter
      if (searchFilters.status !== "all" && matchesSearch) {
        matchesSearch = category.cat_active === (searchFilters.status === "active" ? 1 : 0);
      }

      // Check description existence filter
      if (searchFilters.hasDescription !== "all" && matchesSearch) {
        if (searchFilters.hasDescription === "with") {
          matchesSearch = !!category.cat_description;
        } else {
          matchesSearch = !category.cat_description;
        }
      }

      // Fallback to original search term if no filters but search term exists
      if (!hasActiveSearchFilters && searchTerm && matchesSearch) {
        const searchLower = searchTerm.toLowerCase();
        matchesSearch =
          category.cat_code?.toLowerCase().includes(searchLower) ||
          category.cat_name?.toLowerCase().includes(searchLower) ||
          category.cat_description?.toLowerCase().includes(searchLower) ||
          (category.cat_active ? "active" : "inactive").includes(searchLower);
      }

      if (!matchesSearch) return false;
    }

    // Apply column filters
    for (const [column, filters] of Object.entries(columnFilters)) {
      if (filters.length > 0) {
        const cellValue = category[column];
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
  const currentRecords = filteredCats.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(filteredCats.length / recordsPerPage);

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
    const code = form.cat_code.toUpperCase().trim();
    const name = form.cat_name.trim().toLowerCase();

    // During editing, exclude the current record from validation
    const otherCats = editing ? cats.filter(c => c.cat_id !== editing.cat_id) : cats;

    const isCodeDuplicate = otherCats.some(c =>
      c.cat_code.toUpperCase() === code
    );

    const isNameDuplicate = otherCats.some(c =>
      c.cat_name.trim().toLowerCase() === name
    );

    return {
      isCodeDuplicate,
      isNameDuplicate,
      isValid: !isCodeDuplicate && !isNameDuplicate
    };
  };

  // 🔹 UPDATED: Submit function with immediate UI update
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
        await API.put(`/cats/${editing.cat_id}`, form);
        alert('Category updated successfully!');
        setEditing(null);
        await load(); // Reload to get updated data
      } else {
        const response = await API.post("/cats", form);
        alert('Category added successfully!');

        // Immediately add the new category to the top of the list
        const newCategory = response.data;
        if (newCategory) {
          setCats(prevCats => [newCategory, ...prevCats]);
        }
      }

      // Reset form
      setForm({
        cat_code: "",
        cat_name: "",
        cat_description: "",
        cat_active: 1
      });

      // Only reload if editing, otherwise we've already updated the state
      if (editing) {
        await load();
      }
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  const edit = (c) => {
    setEditing(c);
    setForm({
      cat_code: c.cat_code,
      cat_name: c.cat_name,
      cat_description: c.cat_description,
      cat_active: c.cat_active,
    });

    // Reset validation states when editing
    setIsUniqueCode(true);
    setIsUniqueName(true);
  };

  const remove = async (id) => {
    if (!window.confirm("Delete category?")) return;
    try {
      await API.delete(`/cats/${id}`);
      await load();
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  // Real-time validation for code
  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase();
    if (/^[A-Z0-9]*$/.test(value)) {
      setForm({ ...form, cat_code: value });

      // Real-time validation for code
      const otherCats = editing ? cats.filter(c => c.cat_id !== editing.cat_id) : cats;
      const isDuplicate = otherCats.some(c =>
        c.cat_code.toUpperCase() === value.trim()
      );
      setIsUniqueCode(!isDuplicate);
    }
  };

  // Real-time validation for name
  const handleNameChange = (e) => {
    const value = e.target.value;
    // Allow only letters and spaces
    if (/^[A-Za-z\s]*$/.test(value)) {
      setForm({ ...form, cat_name: value });

      // Real-time validation for name
      const otherCats = editing ? cats.filter(c => c.cat_id !== editing.cat_id) : cats;
      const isDuplicate = otherCats.some(c =>
        c.cat_name.trim().toLowerCase() === value.trim().toLowerCase()
      );
      setIsUniqueName(!isDuplicate);
    }
  };

  // 🔹 Download modal handlers
  const handleDownloadClick = () => {
    // Initialize selected columns with current visible columns
    setSelectedColumns({
      cat_code: visibleColumns.cat_code,
      cat_name: visibleColumns.cat_name,
      cat_description: visibleColumns.cat_description,
      cat_active: visibleColumns.cat_active,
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
      cat_code: true,
      cat_name: true,
      cat_description: true,
      cat_active: true,
    });
  };

  const deselectAllColumns = () => {
    setSelectedColumns({
      cat_code: false,
      cat_name: false,
      cat_description: false,
      cat_active: false,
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
      const dataToDownload = searchTerm || hasActiveFilters ? filteredCats : cats;

      // Simulate some delay to show loading state (optional)
      await new Promise(resolve => setTimeout(resolve, 500));

      if (format === "pdf") {
        setDownloadProgress('Generating PDF document...');

        const doc = new jsPDF();

        // Define columns based on selection
        const headers = ["#"];
        const columnKeys = ["srNo"];

        if (selectedColumns.cat_code) {
          headers.push("Code");
          columnKeys.push("cat_code");
        }
        if (selectedColumns.cat_name) {
          headers.push("Name");
          columnKeys.push("cat_name");
        }
        if (selectedColumns.cat_description) {
          headers.push("Description");
          columnKeys.push("cat_description");
        }
        if (selectedColumns.cat_active) {
          headers.push("Status");
          columnKeys.push("cat_active");
        }

        setDownloadProgress('Adding table data to PDF...');

        autoTable(doc, {
          head: [headers],
          body: dataToDownload.map((c, i) => {
            const row = [i + 1];
            if (selectedColumns.cat_code) row.push(c.cat_code);
            if (selectedColumns.cat_name) row.push(c.cat_name);
            if (selectedColumns.cat_description) row.push(c.cat_description);
            if (selectedColumns.cat_active) row.push(c.cat_active ? "Active" : "Inactive");
            return row;
          }),
          startY: 35,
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
          margin: { top: 30 },
          didDrawPage: (data) => {
            doc.setFontSize(16);
            doc.setTextColor(0, 123, 255);
            doc.text(
              "Categories List",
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
                data.settings.margin.left,
                30
              );
            }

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

        doc.save("Categories_List.pdf");
        setDownloadProgress('PDF download completed!');

      } else if (format === "excel") {
        try {
          setDownloadProgress('Creating Excel workbook...');

          // Create a new workbook
          const workbook = new ExcelJS.Workbook();
          const worksheet = workbook.addWorksheet('Categories List');

          // Add title row
          const titleRow = worksheet.getRow(1);
          titleRow.getCell(1).value = 'Categories List';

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
          if (selectedColumns.cat_code) headers.push('Code');
          if (selectedColumns.cat_name) headers.push('Name');
          if (selectedColumns.cat_description) headers.push('Description');
          if (selectedColumns.cat_active) headers.push('Status');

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
          dataToDownload.forEach((category, index) => {
            const row = worksheet.getRow(currentRow);
            const isEvenRow = (currentRow % 2) === 0;

            const rowData = [index + 1];
            if (selectedColumns.cat_code) rowData.push(category.cat_code);
            if (selectedColumns.cat_name) rowData.push(category.cat_name);
            if (selectedColumns.cat_description) rowData.push(category.cat_description);
            if (selectedColumns.cat_active) rowData.push(category.cat_active ? 'Active' : 'Inactive');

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
              if (colIndex === 0 || (selectedColumns.cat_active && colIndex === headers.length - 1 && headers[headers.length - 1] === 'Status')) {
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
              if (selectedColumns.cat_active && colIndex === headers.length - 1 && headers[headers.length - 1] === 'Status') {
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
          if (selectedColumns.cat_code) columnWidths.push({ width: 15 });
          if (selectedColumns.cat_name) columnWidths.push({ width: 25 });
          if (selectedColumns.cat_description) columnWidths.push({ width: 40 });
          if (selectedColumns.cat_active) columnWidths.push({ width: 12 });

          worksheet.columns = columnWidths;

          setDownloadProgress('Generating Excel file...');

          // Generate Excel file
          const buffer = await workbook.xlsx.writeBuffer();
          const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          });

          setDownloadProgress('Finalizing download...');
          await new Promise(resolve => setTimeout(resolve, 300));

          saveAs(blob, 'Categories_List.xlsx');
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

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);

        let importedCount = 0;
        let errorCount = 0;

        for (const r of rows) {
          try {
            if (r.Code && r.Name) {
              // Check for duplicates before importing
              const isCodeDuplicate = cats.some(c => c.cat_code === r.Code);
              const isNameDuplicate = cats.some(c => c.cat_name === r.Name);

              if (isCodeDuplicate) {
                console.error(`Code "${r.Code}" already exists`);
                errorCount++;
                continue;
              }

              if (isNameDuplicate) {
                console.error(`Name "${r.Name}" already exists`);
                errorCount++;
                continue;
              }

              await API.post("/cats", {
                cat_code: r.Code,
                cat_name: r.Name,
                cat_description: r.Description || "",
                cat_active: r.Status?.toLowerCase() === "active" ? 1 : 0,
              });
              importedCount++;
            }
          } catch (err) {
            console.error(`Failed to import row:`, r, err);
            errorCount++;
          }
        }

        // Reset the file input
        e.target.value = '';

        if (errorCount > 0) {
          alert(`Import completed with ${errorCount} error(s). ${importedCount} categories imported successfully.`);
        } else {
          alert(`Excel data imported successfully! ${importedCount} categories imported.`);
        }

        await load();
      };
      reader.onerror = () => {
        alert("Failed to read the file.");
        e.target.value = ''; // Reset on error too
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      console.error(err);
      alert("Failed to import Excel file.");
      e.target.value = ''; // Reset on error too
    }
  };

  // ✅ Handle checkbox toggle for visible columns
  const toggleColumn = (column) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [column]: !prev[column],
    }));
  };

  return (
    <div className="category-page py-4">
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

      <div className="container rounded-4">
        {/* ✅ Header */}
        <div className="card shadow-lg border-0 rounded-4 mb-4">
          <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center rounded-top-4">
            <h3 className="mb-0 fw-bold">
              <i className="bi bi-tags-fill"></i> Add New Category
            </h3>
          </div>

          {/* ✅ Form */}
          <div className="card-body bg-light">
            <form onSubmit={submit} className="row g-3 align-items-end">
              <div className="col-md-3">
                <label className="form-label fw-semibold">Code *</label>
                <input
                  className={`form-control ${form.cat_code && (!/^[A-Z0-9]+$/.test(form.cat_code) || !isUniqueCode)
                    ? "is-invalid"
                    : ""
                    }`}
                  placeholder="CAT001"
                  value={form.cat_code}
                  onChange={handleCodeChange}
                  required
                />
                {form.cat_code && !/^[A-Z0-9]+$/.test(form.cat_code) && (
                  <small className="text-danger">
                    Only uppercase letters (A–Z) and numbers (0–9) are allowed.
                  </small>
                )}
                {!isUniqueCode && (
                  <small className="text-danger">
                    This code already exists. Please enter a unique one.
                  </small>
                )}
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Name *</label>
                <input
                  className={`form-control ${form.cat_name && (!/^[A-Za-z\s]+$/.test(form.cat_name) || !isUniqueName)
                    ? "is-invalid"
                    : ""
                    }`}
                  placeholder="Category Name"
                  value={form.cat_name}
                  onChange={handleNameChange}
                  required
                />
                {form.cat_name && !/^[A-Za-z\s]+$/.test(form.cat_name) && (
                  <small className="text-danger">
                    Only letters and spaces are allowed.
                  </small>
                )}
                {!isUniqueName && (
                  <small className="text-danger">
                    This name already exists. Please enter a unique one.
                  </small>
                )}
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Description</label>
                <input
                  className="form-control"
                  placeholder="Enter description"
                  value={form.cat_description}
                  onChange={(e) =>
                    setForm({ ...form, cat_description: e.target.value })
                  }
                />
              </div>

              <div className="col-md-2">
                <label className="form-label fw-semibold">Status</label>
                <select
                  className="form-select "
                  value={form.cat_active}
                  onChange={(e) =>
                    setForm({ ...form, cat_active: Number(e.target.value) })
                  }
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>

              <div className="col-md-12 text-end">
                <button
                  className="btn btn-primary px-4 rounded-pill shadow-sm fw-semibold"
                  disabled={!isUniqueCode || !isUniqueName}
                >
                  {editing ? "Update" : "+ Add Category"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ✅ Table */}
        <div className="card shadow-lg border-0 rounded-4 mt-5">
          <div className="card-header bg-secondary text-white d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-tags-fill "></i> Category List
            </h5>

            <div className="d-flex gap-2 align-items-center">
              {/* ✅ Enhanced Search Bar with User-Friendly Filters */}
              <div className="position-relative">
                <div className="input-group input-group-sm" style={{ width: "300px" }}>
                  <span className="input-group-text bg-light border-end-0">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder="Search categories..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button
                      className="btn btn-outline-secondary border-start-0 "
                      type="button"
                      onClick={() => setSearchTerm("")}
                    >
                      <i className="bi bi-x "></i>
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
                        <label className="form-label small fw-semibold text-black">Code :</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Filter by code..."
                          value={searchFilters.code}
                          onChange={(e) => handleSearchFilterChange('code', e.target.value)}
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-black">Name :</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Filter by name..."
                          value={searchFilters.name}
                          onChange={(e) => handleSearchFilterChange('name', e.target.value)}
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-black">Description :</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Filter by description..."
                          value={searchFilters.description}
                          onChange={(e) => handleSearchFilterChange('description', e.target.value)}
                        />
                      </div>

                      <div className="col-6">
                        <label className="form-label small fw-semibold text-black">Status :</label>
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

                      <div className="col-6">
                        <label className="form-label small fw-semibold text-black">Description :</label>
                        <select
                          className="form-select form-select-sm"
                          value={searchFilters.hasDescription}
                          onChange={(e) => handleSearchFilterChange('hasDescription', e.target.value)}
                        >
                          <option value="all">All</option>
                          <option value="with">With Description</option>
                          <option value="without">Without Description</option>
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
                    style={{ right: 0, top: "110%", zIndex: 10, width: "160%" }}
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
                          {col.replace("cat_", "").replace("_", " ")}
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
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleImport}
                  hidden
                />
              </label>
            </div>
          </div>

          {/* ✅ Search and Filter Results Info */}
          {(searchTerm || hasActiveFilters) && (
            <div className="card-body py-2 border-bottom">
              <div className="text-muted small">
                Showing {filteredCats.length} of {cats.length} categories
                {filteredCats.length === 0 && (
                  <span className="ms-2">- No matching categories found</span>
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

          <div className="card-body bg-white">
            <table className="table table-striped table-hover table-bordered align-middle">
              <thead className="table-primary text-center table-dark">
                <tr>
                  <th>Sr.No.</th>
                  {visibleColumns.cat_code && (
                    <th>
                      <div className="d-flex align-items-center justify-content-between">
                        <span>Code</span>
                        <div className="position-relative">
                          <button
                            className="btn btn-link btn-sm text-white p-0 ms-1"
                            onClick={() => setActiveFilter(activeFilter === 'cat_code' ? null : 'cat_code')}
                            title="Filter Code"
                          >
                            <i className={`bi bi-funnel${columnFilters.cat_code.length > 0 ? '-fill text-warning' : ''}`}></i>
                          </button>
                          {activeFilter === 'cat_code' && (
                            <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                              style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <small className="fw-bold text-black">Filter Code</small>
                                <div>
                                  <button
                                    className="btn btn-sm btn-outline-success py-0 me-1"
                                    onClick={() => selectAllColumn('cat_code')}
                                    title="Select All"
                                  >
                                    <i className="bi bi-check-all"></i>
                                  </button>
                                  {columnFilters.cat_code.length > 0 && (
                                    <button
                                      className="btn btn-sm btn-outline-danger py-0"
                                      onClick={() => clearColumnFilter('cat_code')}
                                      title="Clear Filter"
                                    >
                                      <i className="bi bi-x-circle"></i>
                                    </button>
                                  )}
                                </div>
                              </div>
                              {getColumnValues('cat_code').map(value => (
                                <div key={value} className="form-check">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    checked={columnFilters.cat_code.includes(value)}
                                    onChange={() => toggleFilter('cat_code', value)}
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
                  {visibleColumns.cat_name && (
                    <th>
                      <div className="d-flex align-items-center justify-content-between">
                        <span>Name</span>
                        <div className="position-relative">
                          <button
                            className="btn btn-link btn-sm text-white p-0 ms-1"
                            onClick={() => setActiveFilter(activeFilter === 'cat_name' ? null : 'cat_name')}
                            title="Filter Name"
                          >
                            <i className={`bi bi-funnel${columnFilters.cat_name.length > 0 ? '-fill text-warning' : ''}`}></i>
                          </button>
                          {activeFilter === 'cat_name' && (
                            <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                              style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <small className="fw-bold text-black">Filter Name</small>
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
                  {visibleColumns.cat_description && (
                    <th>
                      <div className="d-flex align-items-center justify-content-between">
                        <span>Description</span>
                        <div className="position-relative">
                          <button
                            className="btn btn-link btn-sm text-white p-0 ms-1"
                            onClick={() => setActiveFilter(activeFilter === 'cat_description' ? null : 'cat_description')}
                            title="Filter Description"
                          >
                            <i className={`bi bi-funnel${columnFilters.cat_description.length > 0 ? '-fill text-warning' : ''}`}></i>
                          </button>
                          {activeFilter === 'cat_description' && (
                            <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                              style={{ left: 0, top: '100%', zIndex: 20, minWidth: '200px', maxHeight: '300px', overflowY: 'auto' }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <small className="fw-bold text-black">Filter Description</small>
                                <div>
                                  <button
                                    className="btn btn-sm btn-outline-success py-0 me-1"
                                    onClick={() => selectAllColumn('cat_description')}
                                    title="Select All"
                                  >
                                    <i className="bi bi-check-all"></i>
                                  </button>
                                  {columnFilters.cat_description.length > 0 && (
                                    <button
                                      className="btn btn-sm btn-outline-danger py-0"
                                      onClick={() => clearColumnFilter('cat_description')}
                                      title="Clear Filter"
                                    >
                                      <i className="bi bi-x-circle"></i>
                                    </button>
                                  )}
                                </div>
                              </div>
                              {getColumnValues('cat_description').map(value => (
                                <div key={value} className="form-check">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    checked={columnFilters.cat_description.includes(value)}
                                    onChange={() => toggleFilter('cat_description', value)}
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
                  {visibleColumns.cat_active && (
                    <th>
                      <div className="d-flex align-items-center justify-content-between">
                        <span>Status</span>
                        <div className="position-relative">
                          <button
                            className="btn btn-link btn-sm text-white p-0 ms-1"
                            onClick={() => setActiveFilter(activeFilter === 'cat_active' ? null : 'cat_active')}
                            title="Filter Status"
                          >
                            <i className={`bi bi-funnel${columnFilters.cat_active.length > 0 ? '-fill text-warning' : ''}`}></i>
                          </button>
                          {activeFilter === 'cat_active' && (
                            <div className="position-absolute bg-white border rounded p-2 shadow mt-1 text-black"
                              style={{ left: 0, top: '100%', zIndex: 20, minWidth: '150px' }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <small className="fw-bold text-black">Filter Status</small>
                                <div>
                                  <button
                                    className="btn btn-sm btn-outline-success py-0 me-1"
                                    onClick={() => selectAllColumn('cat_active')}
                                    title="Select All"
                                  >
                                    <i className="bi bi-check-all"></i>
                                  </button>
                                  {columnFilters.cat_active.length > 0 && (
                                    <button
                                      className="btn btn-sm btn-outline-danger py-0"
                                      onClick={() => clearColumnFilter('cat_active')}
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
                                  checked={columnFilters.cat_active.includes(1)}
                                  onChange={() => toggleFilter('cat_active', 1)}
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
                                  checked={columnFilters.cat_active.includes(0)}
                                  onChange={() => toggleFilter('cat_active', 0)}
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
                {currentRecords.length > 0 ? (
                  currentRecords.map((c, i) => (
                    <tr key={c.cat_id}>
                      <td>{indexOfFirstRecord + i + 1}</td>
                      {visibleColumns.cat_code && <td>{c.cat_code}</td>}
                      {visibleColumns.cat_name && <td>{c.cat_name}</td>}
                      {visibleColumns.cat_description && (
                        <td>{c.cat_description}</td>
                      )}
                      {visibleColumns.cat_active && (
                        <td>
                          <span
                            className={`badge ${c.cat_active ? "bg-success" : "bg-danger"
                              }`}
                          >
                            {c.cat_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      )}
                      {visibleColumns.actions && (
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary me-2 rounded-pill px-3"
                            onClick={() => edit(c)}
                          >
                            <i className="bi bi-pencil-square"></i> Edit
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-pill px-3 "
                            onClick={() => remove(c.cat_id)}
                          >
                            <i className="bi bi-trash3"></i> Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-muted py-3">
                      {searchTerm || hasActiveFilters ? "No matching categories found." : "No categories found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* ✅ Enhanced Pagination - Centered */}
            {filteredCats.length > recordsPerPage && (
              <div className="card-footer">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="text-muted small">
                    Showing {indexOfFirstRecord + 1} to {Math.min(indexOfLastRecord, filteredCats.length)} of {filteredCats.length} entries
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
        </div>
      </div>

      {/* 🔹 Download Modal with Dropdown */}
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
                        {Object.values(selectedColumns).filter(Boolean).length === 4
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
                        style={{ zIndex: 1050, maxHeight: '250px', overflowY: 'auto' }}
                      >
                        <div className="p-3">
                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cat_code}
                              onChange={() => handleColumnToggle('cat_code')}
                              id="dropdown-code"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-code">
                              <i className="bi bi-hash me-2 text-primary"></i> Code
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cat_name}
                              onChange={() => handleColumnToggle('cat_name')}
                              id="dropdown-name"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-name">
                              <i className="bi bi-tag me-2 text-success"></i> Name
                            </label>
                          </div>

                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cat_description}
                              onChange={() => handleColumnToggle('cat_description')}
                              id="dropdown-description"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-description">
                              <i className="bi bi-text-left me-2 text-info"></i> Description
                            </label>
                          </div>

                          <div className="form-check mb-3">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={selectedColumns.cat_active}
                              onChange={() => handleColumnToggle('cat_active')}
                              id="dropdown-status"
                            />
                            <label className="form-check-label w-100" htmlFor="dropdown-status">
                              <i className="bi bi-toggle-on me-2 text-warning"></i> Status
                            </label>
                          </div>

                          <div className="border-top pt-2 d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary flex-fill"
                              onClick={() => {
                                selectAllColumns();
                              }}
                              type="button"
                            >
                              <i className="bi bi-check-all me-1"></i> Select All
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary flex-fill"
                              onClick={() => {
                                deselectAllColumns();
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