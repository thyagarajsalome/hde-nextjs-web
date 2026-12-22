"use client";
import { useState } from 'react';
import { useRouter } from "next/navigation";
import { supabase } from '../config/supabaseClient';
import { useUser } from '../context/UserContext';
import { ProjectService } from '../services/projectService';
import { useToast } from '../context/ToastContext';
import {
  formatAmountInWords,
  resolvePdfDomain,
  sanitizePdfText,
} from '../utils/pdfFormat';

export const useProjectActions = (projectType: string) => {
  const { user, credits, planTier, hasPaid, refreshProfile } = useUser();
  const navigate = useRouter();
  const { showToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // --- 1. SAVE PROJECT LOGIC ---
  const saveProject = async (data: any, totalCost: number) => {
    if (!user) {
      showToast("Please sign in to save projects", "info");
      navigate.push('/signin');
      return;
    }

    // Client-side quick check for non-Pro and unpaid users to avoid unnecessary DB calls
    if (planTier !== 'pro' && !hasPaid && credits <= 0) {
      showToast("No save credits remaining. Please upgrade your plan.", "error");
      navigate.push('/upgrade');
      return;
    }

    const name = prompt("Enter a name for this project:");
    if (!name) return;

    setIsSaving(true);
    try {
      // Step 1: Call the RPC function FIRST to verify usage limits and deduct credits
      // This ensures we don't save a project if the user has reached their daily/monthly cap
      const { error: rpcError } = await supabase.rpc('deduct_project_credit', {
        user_uuid: user.id
      });

      if (rpcError) {
        // If user is a verified paid or pro customer, allow save even if RPC credit deduction errored
        if (hasPaid || planTier === 'pro') {
          console.warn("RPC credit deduction warning for paid/pro user:", rpcError.message);
        } else {
          // Handle specific Pro limit errors from the SQL function
          if (rpcError.message.includes("limit")) {
            showToast(rpcError.message, "error");
            return;
          }
          // Handle standard credit exhaustion
          if (rpcError.message.includes("Insufficient credits")) {
            showToast("Insufficient credits. Redirecting to upgrade page...", "error");
            navigate.push('/upgrade');
            return;
          }
          throw rpcError;
        }
      }

      // Step 2: Save project data after successful credit validation/deduction
      await ProjectService.save({
        user_id: user.id,
        name,
        type: projectType,
        data: { ...data, totalCost },
        date: new Date().toISOString(),
      });

      // Step 3: Refresh local profile to update the UI counters (credits, usage counts)
      await refreshProfile();

      // Step 4: Clear the temporary auto-saved draft
      try {
        const key = `hde_draft_${user.id}_${projectType}`;
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(key);
        }
      } catch (err) {
        console.warn("Failed to clear draft after save:", err);
      }
      
      showToast("Project saved successfully!", "success");
    } catch (error: any) {
      console.error("Save error:", error);
      showToast(error.message || "Failed to save project.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // --- 2. ORIGINAL IMAGE-BASED PDF (Fallback) ---
  const downloadPDF = async (elementRef: React.RefObject<HTMLElement>, fileName: string) => {
    if (!elementRef.current) return;
    setIsDownloading(true);
    showToast("Generating PDF...", "info");
    
    try {
      const html2canvas = (await import("html2canvas")).default;
      const jsPDF = (await import("jspdf")).default;
      const canvas = await html2canvas(elementRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${fileName}.pdf`);
      showToast("PDF downloaded successfully!", "success");
    } catch (error) {
      console.error("PDF Error", error);
      showToast("Failed to generate PDF.", "error");
    } finally {
      setIsDownloading(false);
    }
  };

  // --- Region Helpers ---
  const isUSProject = projectType.startsWith('usa-');
  const isDubaiProject = projectType.startsWith('dubai-');

  // --- 3. NEW UNIVERSAL SPREADSHEET-STYLE PDF ---
  const downloadSpreadsheetPDF = async (
    projectName: string, 
    headers: string[], 
    rows: (string | number)[][], 
    footerLabel?: string, 
    footerValue?: string | number,
    projectSpecs: string[] = []
  ) => {
    setIsDownloading(true);
    showToast("Generating PDF...", "info");
    try {
      const jsPDF = (await import("jspdf")).default;
      const autoTable = (await import("jspdf-autotable")).default;
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: isUSProject ? "letter" : "a4",
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const pdfDomain = resolvePdfDomain(projectType);

      // --- Watermark ---
      doc.setTextColor(245, 245, 245);
      doc.setFontSize(60);
      doc.setFont("helvetica", "bold");
      // Rotate text for diagonal watermark
      doc.text("HOME DESIGN ENGLISH", pageWidth / 2, pageHeight / 2, { angle: 45, align: "center" });
      
      // --- Header Brand ---
      doc.setDrawColor(217, 164, 67); // Gold accent
      doc.setLineWidth(2);
      doc.line(14, 15, pageWidth - 14, 15);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text("HDE", 14, 25);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text("Home Design English", 26, 25);
      
      doc.setFontSize(9);
      doc.text(pdfDomain, 14, 30);
      doc.text("Email: hdeadmin@gmail.com", 14, 35);
      
      const categoryLabel = `ESTIMATE REPORT`;
      doc.setFont("helvetica", "bold");
      doc.setTextColor(217, 164, 67);
      doc.text(categoryLabel, pageWidth - 14 - doc.getTextWidth(categoryLabel), 25);
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(projectType.toUpperCase(), pageWidth - 14 - doc.getTextWidth(projectType.toUpperCase()), 30);

      // --- Estimate Title ---
      const titleText = sanitizePdfText(
        projectName
          .replace(/-/g, " ")
          .replace(/\w\S*/g, (w) => w.replace(/^\w/, (c) => c.toUpperCase()))
      );
      doc.setFontSize(16);
      doc.setTextColor(30, 30, 30);
      doc.setFont("helvetica", "bold");
      doc.text(titleText, 14, 48);

      // --- Metadata Block ---
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(80, 80, 80);
      doc.text(`Date: ${new Date().toLocaleDateString(isUSProject || isDubaiProject ? "en-US" : "en-IN")}`, 14, 54);
      
      let specY = 59;
      if (projectSpecs.length > 0) {
        projectSpecs.forEach(spec => {
          const lines = doc.splitTextToSize(sanitizePdfText(spec), pageWidth - 28);
          doc.text(lines, 14, specY);
          specY += lines.length * 4.5;
        });
      }

      // Horizontal Divider
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.5);
      doc.line(14, specY + 2, pageWidth - 14, specY + 2);

      // Sanitize Unicode characters for jsPDF Helvetica compatibility
      const cleanHeaders = headers.map(h => sanitizePdfText(h));
      const cleanRows = rows.map(r => r.map(c => sanitizePdfText(c)));

      let footData = undefined;
      if (footerLabel && footerValue !== undefined && headers.length > 0) {
        const footRow = Array(headers.length).fill("");
        if (headers.length >= 2) {
          footRow[headers.length - 2] = sanitizePdfText(footerLabel);
          footRow[headers.length - 1] = sanitizePdfText(footerValue);
        } else {
          footRow[0] = `${sanitizePdfText(footerLabel)}: ${sanitizePdfText(footerValue)}`;
        }
        footData = [footRow];
      }

      autoTable(doc, {
        startY: specY + 8,
        head: [cleanHeaders],
        body: cleanRows,
        theme: "striped", 
        styles: {
          font: "helvetica",
          fontSize: 9,
          cellPadding: 5,
          textColor: [40, 40, 40], 
        },
        headStyles: {
          fillColor: [30, 30, 30], 
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: {
          [Math.max(0, headers.length - 1)]: { halign: "right", fontStyle: "bold" }
        },
        foot: footData,
        footStyles: {
          fillColor: [245, 245, 245],
          textColor: [30, 30, 30],
          fontStyle: "bold",
        },
        // Add Page Numbers in Footer
        didDrawPage: function () {
          doc.setFontSize(8);
          doc.setFont("helvetica", "italic");
          doc.setTextColor(150, 150, 150);
          doc.text(`Generated by Home Design English (${pdfDomain}). Estimates reflect approximate local market factors.`, 14, pageHeight - 10);
          
          const pageStr = "Page " + doc.getNumberOfPages();
          doc.text(pageStr, pageWidth - 14 - doc.getTextWidth(pageStr), pageHeight - 10);
        }
      });

      // Amount in Words (Wrapped Highlighted Box)
      if (footerValue !== undefined && footerValue !== "") {
        let boxStartY = ((doc as any).lastAutoTable?.finalY || specY + 8) + 8;
        const words = formatAmountInWords(footerValue, projectType);
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        const wrappedWords = doc.splitTextToSize(words, pageWidth - 36);
        const boxHeight = Math.max(18, 11 + wrappedWords.length * 4.5);

        if (boxStartY + boxHeight > pageHeight - 16) {
          doc.addPage();
          boxStartY = 20;
        }

        doc.setDrawColor(217, 164, 67);
        doc.setFillColor(255, 253, 245);
        doc.roundedRect(14, boxStartY, pageWidth - 28, boxHeight, 2, 2, "FD");

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 30, 30);
        doc.text("Total Amount in Words:", 18, boxStartY + 6);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(60, 60, 60);
        doc.text(wrappedWords, 18, boxStartY + 12);
      }

      doc.save(`${projectName.replace(/\s+/g, "-")}.pdf`);
      showToast("PDF downloaded successfully!", "success");

    } catch (error) {
      console.error("PDF Error", error);
      showToast("Failed to generate PDF.", "error");
    } finally {
      setIsDownloading(false);
    }
  };

  const autosaveDraft = async (data: any) => {
    if (!user || typeof window === 'undefined') return;
    try {
      const key = `hde_draft_${user.id}_${projectType}`;
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      console.warn("Autosave draft failed:", err);
    }
  };

  const getAutosaveDraft = async () => {
    if (!user || typeof window === 'undefined') return null;
    try {
      const key = `hde_draft_${user.id}_${projectType}`;
      const saved = window.localStorage.getItem(key);
      return saved ? JSON.parse(saved) : null;
    } catch (err) {
      console.warn("Retrieve draft failed:", err);
      return null;
    }
  };

  const deleteAutosaveDraft = async () => {
    if (!user || typeof window === 'undefined') return;
    try {
      const key = `hde_draft_${user.id}_${projectType}`;
      window.localStorage.removeItem(key);
    } catch (err) {
      console.warn("Delete draft failed:", err);
    }
  };

  return { 
    saveProject, 
    downloadPDF, 
    downloadSpreadsheetPDF, 
    isSaving, 
    isDownloading,
    autosaveDraft,
    getAutosaveDraft,
    deleteAutosaveDraft
  };
};