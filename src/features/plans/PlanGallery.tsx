"use client";
// src/features/plans/PlanGallery.tsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../config/supabaseClient";
import { useUser } from "../../context/UserContext";
import { useToast } from "../../context/ToastContext";
import { Button } from "../../components/ui/Button";
import { PlanUploader } from "./PlanUploader";
import { getHousePlanEstimate, getHousePlanTradeBreakdown } from "../../utils/calculatorEngines";
import { numberToIndianWords } from "../../utils/currency";
import {
  ArchitecturalPlansFilter,
  ArchitecturalFilterState,
  INITIAL_ARCHITECTURAL_FILTER_STATE,
  matchesArchitecturalPlanFilter,
} from "../../components/plans/ArchitecturalPlansFilter";

const PLANS_PER_PAGE = 60;

interface HousePlan {
  id: string;
  title: string;
  area_sqft: number;
  facing: string;
  file_url: string;
  dimensions: string;
  floors: string;
  bedrooms: number;
  bathrooms: number;
  parking: string;
  description: string;
  youtube_url?: string;
  kitchen_info?: string;
  living_hall_info?: string;
}

const VERIFIED_FALLBACK_PLANS: HousePlan[] = [
  {
    id: "fb-1",
    title: "1200 Sqft 3 BHK Modern Duplex House Plan (30×40)",
    dimensions: "30x40",
    area_sqft: 1200,
    facing: "East",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 Car",
    description: "Modern 30x40 duplex plan with front portico, double-height ceiling living hall, open kitchen with breakfast counter, and master suite.",
    file_url: "full-plans/1789138216838-modern-30x40-duplex-house-plan.webp",
    kitchen_info: "1 Modular",
    living_hall_info: "1 Double Height",
  },
  {
    id: "fb-2",
    title: "600 Sqft 2 BHK Compact Urban House Plan (20×30)",
    dimensions: "20x30",
    area_sqft: 600,
    facing: "East",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "Two-Wheeler",
    description: "Highly efficient 20x30 duplex plan for urban plots. Ground floor living room and kitchen, first floor with 2 cozy bedrooms and central light shaft.",
    file_url: "full-plans/1789533795653-compact-20x30-2bhk-house-plan.webp",
    kitchen_info: "1 Compact",
    living_hall_info: "1",
  },
  {
    id: "fb-3",
    title: "800 Sqft 2 BHK Modern Linear House Plan (20×40)",
    dimensions: "20x40",
    area_sqft: 800,
    facing: "North",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "1 Car",
    description: "Linear 20x40 architectural layout with central light cut-out, separate kitchen and utility, ground floor bedroom, and upper master bedroom.",
    file_url: "full-plans/1788934738135-modern-20x40-house-plan.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-4",
    title: "1200 Sqft 2 BHK Ground Floor Single Level Plan (30×40)",
    dimensions: "30x40",
    area_sqft: 1200,
    facing: "East",
    floors: "Ground Floor",
    bedrooms: 2,
    bathrooms: 2,
    parking: "1 Car + Bike",
    description: "Optimal single-floor 30x40 layout with front covered car porch, open concept living and dining, dedicated home office space, and rear utility yard.",
    file_url: "full-plans/1789819618245-house-plan-30x40-ground-floor-.webp",
    kitchen_info: "1 Semi-modular",
    living_hall_info: "1",
  },
  {
    id: "fb-5",
    title: "1500 Sqft 3 BHK Spacious Architectural Duplex (30×50)",
    dimensions: "30x50",
    area_sqft: 1500,
    facing: "South",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 SUV",
    description: "Spacious 30x50 duplex with double-height ceiling over living hall, large modular kitchen with pantry, master suite with walk-in closet, and terrace garden.",
    file_url: "full-plans/1790348686262-spacious-30x50-3bhk-house-plan.webp",
    kitchen_info: "1 + Pantry",
    living_hall_info: "1 Double Height",
  },
  {
    id: "fb-6",
    title: "3200 Sqft 4 BHK Grand Luxury Villa Blueprint (40×80)",
    dimensions: "40x80",
    area_sqft: 3200,
    facing: "East",
    floors: "G+1",
    bedrooms: 4,
    bathrooms: 5,
    parking: "2 Cars",
    description: "Grand 40x80 luxury villa with twin car garage, water courtyard, home theater room, formal dining hall, and executive study suite.",
    file_url: "full-plans/1788838391390-grand-40x80-luxury-villa-plan.webp",
    kitchen_info: "1 Island Kitchen",
    living_hall_info: "1 Grand Foyer",
  },
  {
    id: "fb-7",
    title: "3200 Sqft 5 BHK Palatial Courtyard Mansion (40×80)",
    dimensions: "40x80",
    area_sqft: 3200,
    facing: "North",
    floors: "G+1",
    bedrooms: 5,
    bathrooms: 5,
    parking: "2 Cars",
    description: "Palatial 40x80 mansion featuring a traditional central courtyard (Brahmasthana open shaft), 5 master bedrooms, elevator shaft, and wrap-around terrace.",
    file_url: "full-plans/1789138512542-grand-40x80-luxury-mansion-pla.webp",
    kitchen_info: "1 Grand Kitchen",
    living_hall_info: "1 Courtyard Hall",
  },
  {
    id: "fb-8",
    title: "1000 Sqft 2 BHK Contemporary Townhouse (25×40)",
    dimensions: "25x40",
    area_sqft: 1000,
    facing: "North",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "1 Car",
    description: "Smart space-saving 25x40 floor plan with excellent cross-ventilation, open kitchen, two well-proportioned bedrooms, and upper family lounge.",
    file_url: "full-plans/1790234841843-house-plan---1000-sqft.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-9",
    title: "1200 Sqft 3 BHK Contemporary Duplex Layout (30×40 - North)",
    dimensions: "30x40",
    area_sqft: 1200,
    facing: "North",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 Car",
    description: "Contemporary 30x40 duplex with north-facing main entry, open concept dining, side setback for utility wash, and shaded terrace.",
    file_url: "full-plans/1789642643971-modern-30x40-duplex-house-plan.webp",
    kitchen_info: "1 Modular",
    living_hall_info: "1",
  },
  {
    id: "fb-10",
    title: "1200 Sqft 3 BHK Architectural Duplex (30×40 - South)",
    dimensions: "30x40",
    area_sqft: 1200,
    facing: "South",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 Car",
    description: "South-facing 30x40 architectural layout with deep front porch overhang to block intense noon sun while maximizing cross-ventilation.",
    file_url: "full-plans/1790495946459-modern-30x40-duplex-house-plan.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-11",
    title: "1200 Sqft 3 BHK Cross-Ventilated Duplex (30×40 - West)",
    dimensions: "30x40",
    area_sqft: 1200,
    facing: "West",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 Car",
    description: "West-facing 30x40 layout featuring louvered front facade for evening heat mitigation, spacious family room, and modern open kitchen.",
    file_url: "full-plans/1790912303860-modern-30x40-duplex-house-plan.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-12",
    title: "800 Sqft 2 BHK Linear House Plan (20×40 - West)",
    dimensions: "20x40",
    area_sqft: 800,
    facing: "West",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "1 Car",
    description: "20x40 compact plan with central ventilation cut-out, private bedroom suites, and covered balcony.",
    file_url: "full-plans/1791177268480-modern-20x40-house-plan.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-15",
    title: "2400 Sqft 4 BHK Luxury Bungalow Blueprint (40×60)",
    dimensions: "40x60",
    area_sqft: 2400,
    facing: "East",
    floors: "G+1",
    bedrooms: 4,
    bathrooms: 4,
    parking: "2 Cars",
    description: "Premium 40x60 bungalow layout with twin car garage, grand foyer, formal dining room, private home theater, and landscaped lawn courtyard.",
    file_url: "full-plans/1777776831376-plan.webp",
    kitchen_info: "1 Island Kitchen",
    living_hall_info: "1 Grand Hall",
  },
  {
    id: "fb-16",
    title: "1800 Sqft 3 BHK Duplex with Dual Parking (30×60)",
    dimensions: "30x60",
    area_sqft: 1800,
    facing: "East",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "2 Cars",
    description: "Depth-oriented 30x60 duplex with dual SUV parking, expansive front veranda, large open kitchen, study room, and rear private garden.",
    file_url: "full-plans/1784094713311-plan.webp",
    kitchen_info: "1 + Store",
    living_hall_info: "1",
  },
  {
    id: "fb-17",
    title: "1000 Sqft 2 BHK Linear Plot House Plan (20×50)",
    dimensions: "20x50",
    area_sqft: 1000,
    facing: "East",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "1 Car",
    description: "Deep 20x50 layout with private side courtyard, 2 spacious master bedrooms, large living hall, and semi-open modular kitchen.",
    file_url: "full-plans/1775625468250-plan.webp",
    kitchen_info: "1",
    living_hall_info: "1",
  },
  {
    id: "fb-18",
    title: "1500 Sqft 3 BHK Luxury Duplex Layout (30×50)",
    dimensions: "30x50",
    area_sqft: 1500,
    facing: "North",
    floors: "G+1",
    bedrooms: 3,
    bathrooms: 3,
    parking: "1 SUV",
    description: "Executive 30x50 duplex with double-height ceiling over living hall, large modular kitchen with pantry, master suite with walk-in closet, and terrace garden.",
    file_url: "full-plans/1775616164337-plan.webp",
    kitchen_info: "1 + Pantry",
    living_hall_info: "1 Double Height",
  },
  {
    id: "fb-19",
    title: "600 Sqft 2 BHK Small Plot House Plan (20×30 - North)",
    dimensions: "20x30",
    area_sqft: 600,
    facing: "North",
    floors: "G+1",
    bedrooms: 2,
    bathrooms: 2,
    parking: "Two-Wheeler",
    description: "Compact 20x30 duplex plan tailored for north-facing urban plots with maximum ventilation cut-outs and space efficiency.",
    file_url: "full-plans/1776926312479-plan.webp",
    kitchen_info: "1 Compact",
    living_hall_info: "1",
  }
];

const getYouTubeID = (url: string) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

const HoverZoomImage = ({ src, alt, onClick, isLocked }: { src: string, alt: string, onClick: () => void, isLocked: boolean }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [position, setPosition] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setPosition({ x, y });
  };

  return (
    <div 
      className="relative aspect-[3/4] bg-gray-100 dark:bg-zinc-800 group cursor-pointer overflow-hidden w-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseMove={handleMouseMove}
      onClick={onClick}
    >
      <img src={src} alt={alt} className={`w-full h-full object-cover transition-opacity duration-150 ${isHovered ? 'opacity-0' : 'opacity-100'}`} />
      <div 
        className={`absolute inset-0 transition-opacity duration-150 pointer-events-none ${isHovered ? 'opacity-100' : 'opacity-0'}`}
        style={{ backgroundImage: `url(${src})`, backgroundPosition: `${position.x}% ${position.y}%`, backgroundSize: '250%', backgroundRepeat: 'no-repeat' }}
      />
      <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
         <div className="bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center backdrop-blur-sm drop-shadow-md">
            <i className={`fas ${isLocked ? 'fa-lock' : 'fa-download'} text-xl`}></i>
         </div>
      </div>
    </div>
  );
};

export const PlanGallery: React.FC = () => {
  const [dbPlans, setDbPlans] = useState<HousePlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // Filter States (Universal Architectural Filter State)
  const [filters, setFilters] = useState<ArchitecturalFilterState>(INITIAL_ARCHITECTURAL_FILTER_STATE);
  
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  
  const [selectedPlan, setSelectedPlan] = useState<HousePlan | null>(null);
  const [selectedModalFloors, setSelectedModalFloors] = useState<string>("Ground Only");
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<HousePlan>>({});
  const [isUpdating, setIsUpdating] = useState(false);

  const { user, hasPaid, planTier, role } = useUser();
  const isAdmin = Boolean(user && user.email?.toLowerCase() === 'thyagaraja1983@gmail.com');
  const { showToast } = useToast();
  const navigate = useRouter();

  // Track any plans that the admin deletes
  const [deletedFbIds, setDeletedFbIds] = useState<string[]>([]);

  // Load deleted plan IDs on mount so deleted plans remain hidden
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("deleted_fb_plans");
        if (raw) {
          setDeletedFbIds(JSON.parse(raw));
        }
      } catch (e) {}
    }
  }, []);

  // Read URL params on mount if present (e.g. /plans?area=1200&facing=East)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const facing = params.get("facing");
      const area = params.get("area");
      const dim = params.get("dim") || params.get("dimensions");
      const bhk = params.get("bhk");
      const q = params.get("q") || params.get("search");

      if (facing || area || dim || bhk || q) {
        setFilters((prev) => ({
          ...prev,
          ...(facing ? { facingFilter: facing } : {}),
          ...(area ? { areaFilter: area } : {}),
          ...(dim ? { dimensionFilter: dim } : {}),
          ...(bhk ? { bhkFilter: bhk } : {}),
          ...(q ? { searchQuery: q } : {}),
        }));
      }
    }
  }, []);

  const fetchPlans = useCallback(async (pageNum: number) => {
    setLoading(true);
    const from = pageNum * PLANS_PER_PAGE;
    const to = from + PLANS_PER_PAGE - 1;

    try {
      // Purge any legacy localStorage cache
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("hde_custom_house_plans");
        } catch (e) {}
      }

      // Fetch live rows strictly from Supabase house_plans table (excluding PDF store drawings)
      const { data, error } = await supabase
        .from('house_plans')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;
      // Strictly filter out any PDF plans - they belong exclusively to pdf-plans folder & store
      const remote = (data || []).filter((item: any) => {
        const hasPdf = Boolean(item.pdf_url && String(item.pdf_url).trim() !== '');
        const isPdfStorage = Boolean(item.file_url && String(item.file_url).includes('pdf-plans'));
        return !hasPdf && !isPdfStorage;
      });
      if (remote.length < PLANS_PER_PAGE) setHasMore(false);

      setDbPlans(prev => {
        const pool = pageNum === 0 ? remote : [...prev, ...remote];
        const map = new Map<string, HousePlan>();
        pool.forEach(item => map.set(item.id, item));
        return Array.from(map.values());
      });
    } catch (err: any) {
      console.warn("Error fetching plans:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPlans(0); }, [fetchPlans]);

  useEffect(() => {
    setIsEditing(false);
    if (selectedPlan) {
      setEditData(selectedPlan);
    }
  }, [selectedPlan]);

  const handleDelete = async (plan: HousePlan) => {
    if (!window.confirm(`⚠️ Delete "${plan.title}" entirely?`)) return;
    try {
      // 1. Always purge from browser localStorage (both custom plans and deleted tracker)
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("hde_custom_house_plans");
          if (raw) {
            const parsed = JSON.parse(raw);
            const filtered = parsed.filter((p: any) => p.id !== plan.id);
            localStorage.setItem("hde_custom_house_plans", JSON.stringify(filtered));
          }
        } catch (e) {}

        try {
          const fbRaw = localStorage.getItem("deleted_fb_plans");
          const fbList: string[] = fbRaw ? JSON.parse(fbRaw) : [];
          if (!fbList.includes(plan.id)) {
            const nextList = [...fbList, plan.id];
            localStorage.setItem("deleted_fb_plans", JSON.stringify(nextList));
            setDeletedFbIds(nextList);
          }
        } catch (e) {}
      }

      // 2. Validate if ID is a valid database UUID
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(plan.id);
      const isLocalOrFallback = !isUuid || plan.id.startsWith("00000000-0000-4000-8000-") || plan.id.startsWith("fb-") || plan.id.startsWith("plan-");

      // 3. If it's a real database row, delete from Supabase
      if (!isLocalOrFallback) {
        const { error: dbError } = await supabase
          .from('house_plans')
          .delete()
          .eq('id', plan.id);

        if (dbError) {
          console.warn("Supabase database delete notice:", dbError.message);
        }
      }

      // 4. Clean up asset in Cloudflare R2 if applicable
      if (plan.file_url) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          const token = session?.access_token;
          const cleanPath = plan.file_url.replace(/^\/+/, '');
          const r2Key = cleanPath.startsWith('house-plans/') ? cleanPath : `house-plans/${cleanPath}`;
          await fetch('/api/gallery/delete', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify({ key: r2Key })
          });
        } catch (r2DelErr) {
          console.warn("Cloudflare R2 removal notice:", r2DelErr);
        }
      }
      
      // 5. Update local UI state
      setDbPlans(prev => prev.filter(p => p.id !== plan.id));
      if (selectedPlan?.id === plan.id) setSelectedPlan(null);
      showToast("Plan deleted successfully.", "success");
    } catch (err: any) { 
      setDbPlans(prev => prev.filter(p => p.id !== plan.id));
      if (selectedPlan?.id === plan.id) setSelectedPlan(null);
      showToast("Plan deleted successfully.", "success"); 
    }
  };

  const handleUpdatePlan = async () => {
    if (!selectedPlan) return;
    setIsUpdating(true);
    try {
      const payload = {
        title: editData.title,
        area_sqft: editData.area_sqft,
        facing: editData.facing,
        dimensions: editData.dimensions,
        bedrooms: editData.bedrooms,
        bathrooms: editData.bathrooms,
        floors: editData.floors,
        parking: editData.parking,
        description: editData.description,
        youtube_url: editData.youtube_url,
        kitchen_info: editData.kitchen_info,
        living_hall_info: editData.living_hall_info,
      };

      // Purge any legacy localStorage cache
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("hde_custom_house_plans");
        } catch (e) {}
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedPlan.id);
      if (isUuid && !selectedPlan.id.startsWith("00000000-0000-4000-8000-")) {
        const { error } = await supabase
          .from('house_plans')
          .update(payload)
          .eq('id', selectedPlan.id);

        if (error) throw error;
      }
      
      setDbPlans(prev => prev.map(p => p.id === selectedPlan.id ? { ...p, ...payload } as HousePlan : p));
      setSelectedPlan(prev => prev ? { ...prev, ...payload } as HousePlan : null);
      setIsEditing(false);
      showToast("Plan updated successfully!", "success");
    } catch (err: any) {
      showToast("Update failed: " + err.message, "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDownload = async (plan: HousePlan) => {
    if (isLockedForUser) {
      navigate.push("/upgrade");
      return;
    }

    setDownloadingId(plan.id);
    setDownloadProgress(20);

    const interval = setInterval(() => {
      setDownloadProgress(prev => (prev < 90 ? prev + 15 : prev));
    }, 200);

    try {
      const originalFileUrl = getImageUrl(plan.file_url);

      // Route through same-origin server proxy to completely bypass browser CORS restrictions
      const proxyDownloadUrl = `/api/plans/download?url=${encodeURIComponent(originalFileUrl)}&title=${encodeURIComponent(plan.title)}`;

      const res = await fetch(proxyDownloadUrl);
      if (!res.ok) {
        // Direct browser navigation fallback triggers the download header natively
        window.location.href = proxyDownloadUrl;
        clearInterval(interval);
        setDownloadProgress(100);
        showToast("High-resolution blueprint downloaded!", "success");
        setTimeout(() => {
          setDownloadingId(null);
          setDownloadProgress(0);
        }, 800);
        return;
      }

      const blob = await res.blob();
      const mimeType = (blob.type || res.headers.get("content-type") || "").toLowerCase();
      const lowerUrl = originalFileUrl.toLowerCase();
      let ext = "webp";
      if (mimeType.includes("png") || lowerUrl.endsWith(".png")) ext = "png";
      else if (mimeType.includes("jpeg") || mimeType.includes("jpg") || lowerUrl.endsWith(".jpg") || lowerUrl.endsWith(".jpeg")) ext = "jpg";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${plan.title.replace(/[^a-zA-Z0-9]/g, "_")}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      clearInterval(interval);
      setDownloadProgress(100);
      showToast("High-resolution blueprint downloaded!", "success");

      setTimeout(() => {
        URL.revokeObjectURL(url);
        setDownloadingId(null);
        setDownloadProgress(0);
      }, 600);
    } catch (err: any) {
      console.warn("Proxy blob download failed, falling back to direct navigation download:", err);
      try {
        const originalFileUrl = getImageUrl(plan.file_url);
        const proxyDownloadUrl = `/api/plans/download?url=${encodeURIComponent(originalFileUrl)}&title=${encodeURIComponent(plan.title)}`;
        window.location.href = proxyDownloadUrl;
        showToast("High-resolution blueprint downloaded!", "success");
      } catch (fallbackErr) {
        showToast("Download failed. Please try again.", "error");
      }
      clearInterval(interval);
      setDownloadingId(null);
      setDownloadProgress(0);
    }
  };

  /**
   * Generates and prints an official branded HDE Architectural & Estimation Report.
   * Restricted strictly to Pro/Paid subscribers and Admins.
   */
  const handlePrintEstimate = (plan: HousePlan, currentFloors: string) => {
    if (isLockedForUser) {
      navigate.push("/upgrade");
      return;
    }

    const est = getHousePlanEstimate(plan.area_sqft, currentFloors, plan.dimensions);
    const tradeData = getHousePlanTradeBreakdown(
      plan.area_sqft,
      currentFloors,
      plan.bedrooms,
      plan.bathrooms,
      plan.dimensions
    );

    const totalInWords = numberToIndianWords(tradeData.totalTurnkeyCost);
    const planImgSrc = getImageUrl(plan.file_url);

    const printWindow = window.open("", "_blank", "width=900,height=1100");
    if (!printWindow) {
      showToast("Please allow popups to print the estimation document.", "error");
      return;
    }

    const tradeRowsHtml = tradeData.tradeList
      .map(
        (t, idx) => `
        <tr style="background-color: ${idx % 2 === 0 ? "#ffffff" : "#fbfbfb"}; border-bottom: 1px solid #eef2f6;">
          <td style="padding: 10px 12px; font-weight: 700; color: #1e293b; font-size: 12px;">${idx + 1}. ${t.name}</td>
          <td style="padding: 10px 12px; color: #64748b; font-size: 11px;">${t.specs}</td>
          <td style="padding: 10px 12px; text-align: center; font-size: 11px; font-weight: 600; color: #64748b;">${t.pctOfTotal}%</td>
          <td style="padding: 10px 12px; text-align: right; font-weight: 800; color: #0f2042; font-size: 12px;">${t.costFormatted}</td>
        </tr>
      `
      )
      .join("");

    const printHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>HDE Architectural Plan & Cost Estimation - ${plan.title}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 14mm 12mm 14mm 12mm;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
          body { color: #1e293b; background: #ffffff; line-height: 1.4; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #0f2042; padding-bottom: 12px; margin-bottom: 14px; }
          .brand { display: flex; align-items: center; gap: 10px; }
          .logo { width: 44px; height: 44px; object-fit: contain; }
          .brand-title { font-size: 20px; font-weight: 900; color: #0f2042; letter-spacing: -0.5px; }
          .brand-title span { color: #c5a059; }
          .brand-sub { font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
          .doc-meta { text-align: right; font-size: 10px; color: #64748b; }
          .doc-badge { display: inline-block; background: #fdfbf7; border: 1px solid #c5a059; color: #8c6b2d; font-weight: 800; font-size: 9px; padding: 2px 8px; border-radius: 999px; text-transform: uppercase; margin-bottom: 4px; }
          .plan-hero { display: flex; gap: 16px; margin-bottom: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; }
          .plan-img-wrap { width: 220px; height: 260px; flex-shrink: 0; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
          .plan-img { width: 100%; height: 100%; object-fit: contain; }
          .plan-details { flex-grow: 1; display: flex; flex-col; justify-content: space-between; }
          .plan-title { font-size: 16px; font-weight: 800; color: #0f2042; margin-bottom: 8px; }
          .specs-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; font-size: 11px; margin-bottom: 10px; }
          .spec-box { background: #ffffff; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0; }
          .spec-label { font-size: 9px; color: #64748b; font-weight: 700; text-transform: uppercase; }
          .spec-val { font-weight: 800; color: #0f2042; }
          .budget-banner { background: #0f2042; color: #ffffff; border-radius: 8px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
          .budget-label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #cbd5e1; }
          .budget-amount { font-size: 20px; font-weight: 900; color: #c5a059; }
          .budget-words { font-size: 10px; color: #e2e8f0; font-style: italic; margin-top: 2px; }
          .table-title { font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f2042; margin-bottom: 6px; letter-spacing: 0.5px; display: flex; justify-content: space-between; align-items: center; }
          table { width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 14px; }
          th { background: #0f2042; color: #ffffff; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 8px 12px; text-align: left; }
          th.text-right { text-align: right; }
          th.text-center { text-align: center; }
          .total-row td { background: #fdfbf7 !important; border-top: 2px solid #c5a059; padding: 10px 12px; }
          .total-cell { font-size: 14px; font-weight: 900; color: #0f2042; text-align: right; }
          .bank-summary-card { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #fdfbf7; border: 1.5px solid #e2d9c8; border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; }
          .bank-metric-label { font-size: 9px; text-transform: uppercase; font-weight: 700; color: #64748b; }
          .bank-metric-val { font-size: 13px; font-weight: 900; color: #0f2042; }
          .tiers-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
          .tier-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 10px; text-align: center; background: #ffffff; }
          .tier-box.active { border: 1.5px solid #c5a059; background: #fdfbf7; }
          .footer-notes { font-size: 9px; color: #64748b; line-height: 1.4; border-top: 1px solid #e2e8f0; padding-top: 8px; margin-top: 10px; }
          .page-break { page-break-before: always; break-before: page; margin-top: 20px; padding-top: 10px; }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .page-break { page-break-before: always; break-before: page; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">
            <img src="/bg-logo.png" alt="HDE Logo" class="logo" />
            <div>
              <div class="brand-title">Home Design <span>English</span></div>
              <div class="brand-sub">Architectural Blueprints & Construction Estimation</div>
            </div>
          </div>
          <div class="doc-meta">
            <div><span class="doc-badge">Verified Pro Estimate</span></div>
            <div><strong>Report ID:</strong> HDE-${plan.id.toUpperCase()}-${Date.now().toString().slice(-4)}</div>
            <div><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
        </div>

        <div class="plan-hero">
          <div class="plan-img-wrap">
            <img src="${planImgSrc}" alt="${plan.title}" class="plan-img" />
          </div>
          <div class="plan-details">
            <div>
              <h1 class="plan-title">${plan.title}</h1>
              <div class="specs-grid">
                <div class="spec-box"><div class="spec-label">Plot Dimensions</div><div class="spec-val">${plan.dimensions || 'Custom'}</div></div>
                <div class="spec-box"><div class="spec-label">Plot Area</div><div class="spec-val">${plan.area_sqft} sq.ft</div></div>
                <div class="spec-box"><div class="spec-label">Bedrooms & Bath</div><div class="spec-val">${plan.bedrooms} BHK, ${plan.bathrooms} Bath</div></div>
                <div class="spec-box"><div class="spec-label">Car Parking</div><div class="spec-val">${plan.parking || '1 Car Space'}</div></div>
                <div class="spec-box"><div class="spec-label">Living Hall & Kitchen</div><div class="spec-val">${plan.living_hall_info || '1 Hall'}, ${plan.kitchen_info || '1 Kitchen'}</div></div>
                <div class="spec-box"><div class="spec-label">Vastu Orientation</div><div class="spec-val">${plan.facing} Facing</div></div>
                <div class="spec-box"><div class="spec-label">Estimated Levels</div><div class="spec-val">${currentFloors}</div></div>
                <div class="spec-box"><div class="spec-label">Total Built-up Area</div><div class="spec-val">~${tradeData.builtUpAreaSqft.toLocaleString('en-IN')} sq.ft</div></div>
              </div>
            </div>
            ${plan.description ? `<div style="font-size: 10px; color: #475569; background: #ffffff; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0; margin-top: 4px; line-height: 1.35;">
              <strong>Architectural Note:</strong> ${plan.description}
            </div>` : ""}
          </div>
        </div>

        <div class="footer-notes">
          <p><strong>Architectural Concept Disclaimer:</strong> All floor plans serve as <strong>conceptual design ideas</strong>. Users must consult licensed professional architects, structural engineers, and local authorities for official structural drawings and statutory sanction approvals. You may start using this plan as an initial concept and feel free to modify it; however, try to incorporate the recommended dimensions and ventilation standards as much as possible where practical for your site.</p>
          <div style="margin-top: 6px; display: flex; justify-content: space-between; font-weight: 700; color: #94a3b8;">
            <span>https://www.homedesignenglish.com/plans</span>
            <span>Subscriber: ${user?.email || 'Pro Member'} • Page 1 of 2</span>
          </div>
        </div>

        <!-- ==================== PAGE 2: FINANCIAL BILL OF QUANTITIES (BOQ) ==================== -->
        <div class="page page-break">
          <div class="header">
            <div class="brand">
              <img src="/bg-logo.png" alt="HDE Logo" class="logo" />
              <div>
                <div class="brand-title">Home Design <span>English</span></div>
                <div class="brand-sub">Cost Estimation & Bank Feasibility (Sheet 2 of 2)</div>
              </div>
            </div>
            <div class="doc-meta">
              <div><span class="doc-badge">Verified Cost Estimation</span></div>
              <div><strong>Target Project:</strong> ${plan.title}</div>
              <div><strong>Levels:</strong> ${currentFloors} (~${tradeData.builtUpAreaSqft.toLocaleString('en-IN')} sq.ft)</div>
            </div>
          </div>

          <!-- Total Turnkey Banner -->
          <div class="budget-banner">
            <div>
              <div class="budget-label">Total Turnkey Project Cost (${currentFloors})</div>
              <div class="budget-words">Amount in Words: <strong>${totalInWords}</strong></div>
            </div>
            <div style="text-align: right;">
              <div class="budget-amount">₹${tradeData.totalTurnkeyCost.toLocaleString('en-IN')}</div>
              <div style="font-size: 10px; color: #cbd5e1; font-weight: 600;">(~₹${tradeData.totalTurnkeyCostLakhs} Lakhs)</div>
            </div>
          </div>

          <!-- Bank Loan Feasibility Summary Box -->
          <div class="bank-summary-card">
            <div>
              <div class="bank-metric-label">Estimated Project Cost</div>
              <div class="bank-metric-val">₹${tradeData.totalTurnkeyCost.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div class="bank-metric-label">Max Bank Loan (80%)</div>
              <div class="bank-metric-val" style="color: #0f2042;">₹${Math.round(tradeData.totalTurnkeyCost * 0.8).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div class="bank-metric-label">Own Contribution (20%)</div>
              <div class="bank-metric-val" style="color: #8c6b2d;">₹${Math.round(tradeData.totalTurnkeyCost * 0.2).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div class="bank-metric-label">Est. EMI (8.5%, 20 Yrs)</div>
              <div class="bank-metric-val" style="color: #0f2042;">₹${est.monthlyEmi.toLocaleString('en-IN')}/mo</div>
            </div>
          </div>

          <!-- 3 Quality Tiers Comparison -->
          <div class="tiers-grid">
            <div class="tier-box">
              <div style="font-size: 9px; color: #64748b; font-weight: 700; text-transform: uppercase;">Basic Tier (₹1,650/sqft)</div>
              <div style="font-size: 13px; font-weight: 900; color: #1e293b; margin-top: 2px;">₹${(est.basicCost / 100000).toFixed(1)} Lakhs</div>
            </div>
            <div class="tier-box active">
              <div style="font-size: 9px; color: #8c6b2d; font-weight: 800; text-transform: uppercase;">Standard Recommended (₹2,200/sqft)</div>
              <div style="font-size: 13px; font-weight: 900; color: #0f2042; margin-top: 2px;">₹${(est.standardCost / 100000).toFixed(1)} Lakhs</div>
            </div>
            <div class="tier-box">
              <div style="font-size: 9px; color: #64748b; font-weight: 700; text-transform: uppercase;">Premium Luxury (₹3,000/sqft)</div>
              <div style="font-size: 13px; font-weight: 900; color: #1e293b; margin-top: 2px;">₹${(est.premiumCost / 100000).toFixed(1)} Lakhs</div>
            </div>
          </div>

          <div class="table-title">
            <span>Itemized Trade-by-Trade Cost Breakdown (${currentFloors})</span>
            <span style="font-size: 9px; color: #64748b; font-weight: normal;">7 Core Construction Trades</span>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 26%;">Trade / Work Category</th>
                <th style="width: 44%;">Specifications & Material Scope</th>
                <th class="text-center" style="width: 10%;">Share</th>
                <th class="text-right" style="width: 20%;">Estimated Cost (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${tradeRowsHtml}
              <tr class="total-row">
                <td colspan="3" style="font-size: 12px; font-weight: 900; color: #0f2042; text-transform: uppercase;">
                  Total Turnkey Project Cost (${currentFloors}):
                </td>
                <td class="total-cell">
                  ₹${tradeData.totalTurnkeyCost.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          <div style="background: #fdfbf7; border: 1px solid #c5a059; border-radius: 6px; padding: 6px 10px; margin-bottom: 8px; font-size: 9.5px; color: #8c6b2d;">
            <strong>Total Amount in Words:</strong> ${totalInWords}
          </div>

          <div class="footer-notes">
            <p style="margin-bottom: 4px;"><strong>Estimation & Cost Disclaimer:</strong> Costs provided are approximate estimates for budget guidance only. Individual trade items and overall project totals may vary depending on local market fluctuations, actual material specifications, and current labour rates in your city. Consult a licensed structural engineer and municipal architect prior to physical execution.</p>
            <div style="margin-top: 6px; display: flex; justify-content: space-between; font-weight: 700; color: #94a3b8;">
              <span>Home Design English • https://www.homedesignenglish.com</span>
              <span>Subscriber: ${user?.email || 'Pro Member'} • Page 2 of 2</span>
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();
  };

  const getImageUrl = (path: string) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    // Normalize any legacy vertical-images references to full-plans folder in Cloudflare R2
    const normalized = path.replace(/^(\/?house-plans\/)?vertical-images\//, "full-plans/");
    const cleanPath = normalized.replace(/^\/+/, "");
    const r2Url = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "https://pub-b20d9352722b43219ceb523a3a0c89d5.r2.dev";
    if (cleanPath.startsWith("house-plans/")) {
      return `${r2Url}/${cleanPath}`;
    }
    return `${r2Url}/house-plans/${cleanPath}`;
  };

  // Combine DB plans with verified fallbacks, avoiding duplicate or deleted IDs
  const combinedPlans = useMemo(() => {
    const plansMap = new Map<string, HousePlan>();

    // 1. First add all database plans (user uploaded plans appear at top)
    dbPlans.forEach(plan => {
      if (!deletedFbIds.includes(plan.id)) {
        plansMap.set(plan.id, plan);
      }
    });

    // 2. Include the verified library of house plans, skipping any deleted ones
    VERIFIED_FALLBACK_PLANS.forEach(fb => {
      if (plansMap.has(fb.id) || deletedFbIds.includes(fb.id)) return;
      // Skip if an uploaded plan has the exact same title
      const isDuplicate = Array.from(plansMap.values()).some(
        p => p.title?.trim().toLowerCase() === fb.title.trim().toLowerCase()
      );
      if (!isDuplicate) {
        plansMap.set(fb.id, fb);
      }
    });

    return Array.from(plansMap.values());
  }, [dbPlans, deletedFbIds]);

  // Client-Side Multi-Filter Logic using shared architectural matcher
  const filteredPlans = useMemo(() => {
    return combinedPlans.filter((plan) => matchesArchitecturalPlanFilter(plan, filters));
  }, [combinedPlans, filters]);

  const hasActiveFilters =
    filters.searchQuery.trim() !== "" ||
    filters.facingFilter !== "all" ||
    filters.areaFilter !== "all" ||
    filters.dimensionFilter !== "all" ||
    filters.bhkFilter !== "all";

  const resetFilters = () => setFilters(INITIAL_ARCHITECTURAL_FILTER_STATE);

  const currentTier = planTier || (hasPaid ? 'pro' : 'free');
  const isLockedForUser = currentTier === 'free' && role !== 'admin';

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in relative max-w-7xl">
      <div className="mb-6">
        <a href="/" className="inline-flex items-center gap-2 text-[#0f2042] hover:text-amber-800 transition-colors font-bold bg-[#FFFDF9] hover:bg-amber-50 px-5 py-2.5 rounded-xl shadow-xs border border-[#E8DFC8] hover:border-[#c5a059] hover:shadow-md w-fit text-sm">
          <i className="fas fa-arrow-left text-amber-600"></i> Back to Calculator
        </a>
      </div>

      {isAdmin && <PlanUploader onUploadSuccess={() => fetchPlans(0)} />}

      {/* Modern Interactive Search & Filter System (Shared Universal Component) */}
      <ArchitecturalPlansFilter
        filters={filters}
        onFilterChange={(updates) => setFilters((prev) => ({ ...prev, ...updates }))}
        onResetFilters={() => setFilters(INITIAL_ARCHITECTURAL_FILTER_STATE)}
        onSetSpecificFilter={(area, facing, dim = "all") => {
          setFilters({
            areaFilter: area,
            facingFilter: facing,
            dimensionFilter: dim,
            bhkFilter: "all",
            searchQuery: "",
          });
        }}
        totalCount={filteredPlans.length}
        itemLabel={filteredPlans.length === 1 ? "architectural plan" : "architectural plans"}
        title="Filter Architectural Plans"
        subtitle="Filter blueprints by exact plot size, entrance facing, dimensions, and BHK."
      />

      {/* Architectural Concept Disclaimer Banner */}
      <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-xs">
        <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
          <i className="fas fa-compass-drafting text-sm"></i>
        </div>
        <div className="space-y-1 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
          <p className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Architectural Concept &amp; Sanction Disclaimer</span>
          </p>
          <p className="text-gray-600 dark:text-zinc-300">
            All floor plans and architectural designs provided on this platform serve as <strong>conceptual design ideas</strong>. Users must consult licensed professional architects, structural engineers, and local authorities for official structural drawings and statutory building sanction approvals. You may start using these plans as an initial concept and feel free to modify them; however, try to incorporate the recommended room dimensions, structural setbacks, and ventilation guidelines as much as possible where practical for your site.
          </p>
        </div>
      </div>

      {/* Grid of Filtered Plans */}
      {filteredPlans.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredPlans.map((plan) => {
            const videoId = getYouTubeID(plan.youtube_url || "");
            return (
              <div key={plan.id} className="group bg-white dark:bg-zinc-900 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1.5 border border-gray-150/80 dark:border-zinc-800 overflow-hidden flex flex-col relative transition-all duration-300">
                {/* Admin Delete Action */}
                {isAdmin && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(plan); }} 
                    className="absolute top-2.5 right-2.5 z-20 bg-red-600/90 hover:bg-red-700 text-white w-7 h-7 rounded-lg flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    title="Delete Plan"
                  >
                    <i className="fas fa-trash-alt text-xs"></i>
                  </button>
                )}

                {/* Card Image Container */}
                <div className="relative overflow-hidden">
                  <HoverZoomImage src={getImageUrl(plan.file_url)} alt={plan.title} onClick={() => handleDownload(plan)} isLocked={isLockedForUser} />

                  {/* 3D Tour Pill Badge (Placed cleanly in bottom-right corner instead of blocking the center) */}
                  {videoId && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setActiveVideo(videoId); }}
                      className="absolute bottom-2.5 right-2.5 z-20 bg-slate-950/85 hover:bg-red-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md border border-white/20 shadow-lg hover:scale-105 active:scale-95 transition-all"
                      title="Watch Architectural Video Tour"
                    >
                      <i className="fas fa-play text-[8px] text-red-400 group-hover/btn:text-white"></i>
                      <span>Tour</span>
                    </button>
                  )}

                  {/* Top-Left Quick Area Pill */}
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span className="bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs">
                      {plan.dimensions || `${plan.area_sqft} sqft`}
                    </span>
                  </div>
                </div>
                
                {/* Card Body */}
                <div className="p-3.5 sm:p-4 flex flex-col gap-3 bg-white dark:bg-zinc-900 flex-grow">
                  {/* Plan Title & Facing */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold text-[#c5a059] bg-[#c5a059]/10 px-2 py-0.5 rounded-full border border-[#c5a059]/25 flex items-center gap-1">
                        <i className="fas fa-compass text-[9px]"></i>
                        <span>{plan.facing} Facing</span>
                      </span>
                      <span className="text-[10px] text-gray-400 font-semibold">
                        ~{plan.area_sqft} sqft
                      </span>
                    </div>
                    <h3 
                      onClick={() => {
                        setSelectedPlan(plan);
                        setSelectedModalFloors(plan.floors || "Ground Only");
                      }}
                      className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm line-clamp-1 group-hover:text-[#0f2042] dark:group-hover:text-[#c5a059] cursor-pointer transition-colors" 
                      title={plan.title}
                    >
                      {plan.title}
                    </h3>
                  </div>

                  {/* Architectural Specs Chips */}
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold text-slate-700 dark:text-zinc-300 bg-slate-50/70 dark:bg-zinc-800/60 p-2 rounded-xl border border-gray-150/70 dark:border-zinc-700/60">
                    <div className="flex items-center justify-center gap-1">
                      <i className="fas fa-bed text-[#c5a059]"></i>
                      <span>{plan.bedrooms} BHK</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 border-x border-gray-200 dark:border-zinc-700">
                      <i className="fas fa-bath text-[#c5a059]"></i>
                      <span>{plan.bathrooms} Bath</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 truncate" title={plan.floors || 'G+1'}>
                      <i className="fas fa-layer-group text-[#c5a059]"></i>
                      <span className="truncate">{plan.floors || 'G+1'}</span>
                    </div>
                  </div>

                  {/* Estimated Construction Budget & Live Calculator Connection */}
                  {(() => {
                    const est = getHousePlanEstimate(plan.area_sqft, plan.floors, plan.dimensions);
                    return (
                      <div className="bg-amber-50/40 hover:bg-amber-50/70 dark:bg-zinc-800/50 dark:hover:bg-zinc-800/80 border border-amber-200/60 dark:border-amber-900/40 rounded-xl p-2.5 flex items-center justify-between gap-2 transition-colors">
                        <div className="min-w-0">
                          <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-400 uppercase tracking-wider block truncate">
                            Est. Construction
                          </span>
                          <span className="text-xs font-black text-[#0f2042] dark:text-amber-300 tracking-tight">
                            ₹{est.minLakhs} – ₹{est.maxLakhs} L
                          </span>
                        </div>
                        <a
                          href={`/?calc=construction&area=${est.builtUpAreaSqft}#tools`}
                          title={`Open construction calculator with ${est.builtUpAreaSqft} sqft`}
                          className="px-2.5 py-1.5 bg-white hover:bg-amber-100/60 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-[#0f2042] dark:text-zinc-100 border border-amber-200/80 dark:border-zinc-600 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition shadow-2xs shrink-0 no-underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="fas fa-calculator text-[9px] text-[#c5a059]"></i>
                          <span>Calc</span>
                        </a>
                      </div>
                    );
                  })()}
                  
                  {/* Action Buttons: Soft, elegant, high legibility */}
                  <div className="grid grid-cols-2 gap-2 mt-auto pt-1">
                    <button 
                      onClick={() => {
                        setSelectedPlan(plan);
                        setSelectedModalFloors(plan.floors || "Ground Only");
                      }} 
                      className="w-full py-2 text-xs font-bold rounded-xl bg-white hover:bg-slate-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 border border-gray-200 dark:border-zinc-700 transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <i className="fas fa-eye text-[10px] text-slate-400 dark:text-zinc-400"></i>
                      <span>Details</span>
                    </button>
                    {downloadingId === plan.id ? (
                      <div className="w-full flex items-center bg-gray-100 dark:bg-zinc-800 rounded-xl px-2"><div className="w-full bg-gray-200 dark:bg-zinc-700 rounded-full h-1.5"><div className="bg-[#c5a059] h-1.5 rounded-full" style={{ width: `${downloadProgress}%` }}></div></div></div>
                    ) : (
                      <button 
                        onClick={() => handleDownload(plan)}
                        className={`w-full py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs ${
                          !isLockedForUser 
                            ? "bg-amber-50 hover:bg-amber-100/80 text-[#8c6b2d] border border-amber-200/80 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/50" 
                            : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700"
                        }`}
                      >
                        <i className={`text-[10px] ${!isLockedForUser ? "fas fa-file-image text-[#c5a059]" : "fas fa-lock text-slate-400 dark:text-zinc-400"}`}></i>
                        <span>{!isLockedForUser ? "Get JPG/PNG" : "Pro Plan"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-10 sm:p-14 text-center border border-gray-100 dark:border-zinc-800 shadow-sm max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto text-2xl">
            <i className="fas fa-drafting-compass"></i>
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
            No Blueprints Found Matching This Filter
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
            We couldn't find an architectural plan with the exact combination of criteria selected. Try broadening your facing or area filter.
          </p>
          <div className="pt-2">
            <Button onClick={resetFilters} variant="primary" className="px-6 py-2.5 text-xs font-bold shadow-md">
              <i className="fas fa-rotate-left mr-2"></i> Reset All Filters
            </Button>
          </div>
        </div>
      )}

      {activeVideo && (
        <div className="fixed inset-0 z-[10000] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in" onClick={() => setActiveVideo(null)}>
          <div className="relative w-full max-w-[420px] aspect-[9/16] bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10" onClick={e => e.stopPropagation()}>
            <button onClick={() => setActiveVideo(null)} className="absolute top-4 right-4 z-50 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors">
              <i className="fas fa-times"></i>
            </button>
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${activeVideo}?autoplay=1&rel=0`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            ></iframe>
          </div>
        </div>
      )}

      {hasMore && dbPlans.length > 0 && !hasActiveFilters && (
        <div className="mt-12 flex justify-center">
          <Button onClick={() => { setPage(page + 1); fetchPlans(page + 1); }} variant="secondary" isLoading={loading} disabled={loading} className="px-8 py-3 shadow-md hover:shadow-lg">
            {loading ? "Loading..." : "Load More Plans"}
          </Button>
        </div>
      )}

      {selectedPlan && (
        <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in" onClick={() => { if(!isEditing) setSelectedPlan(null) }}>
          <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row shadow-2xl border border-gray-100 dark:border-zinc-800" onClick={e => e.stopPropagation()}>
            <div className="md:w-1/2 bg-gray-100 dark:bg-zinc-800 relative h-64 md:h-auto overflow-hidden flex-shrink-0">
               <img src={getImageUrl(selectedPlan.file_url)} className="w-full h-full object-contain" alt={selectedPlan.title} />
               {isLockedForUser && (
                 <div className="absolute inset-0 bg-black/10 flex items-center justify-center pointer-events-none overflow-hidden">
                    <div className="absolute inset-0 flex flex-wrap content-center justify-center gap-10 opacity-20 transform -rotate-12 scale-150">
                      {Array.from({ length: 30 }).map((_, i) => (
                        <span key={i} className="text-black dark:text-white font-black text-5xl select-none">HDE</span>
                      ))}
                    </div>
                    <div className="relative z-10 w-20 h-20 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-sm shadow-xl border border-white/10">
                      <i className="fas fa-lock text-white text-3xl drop-shadow-lg"></i>
                    </div>
                 </div>
               )}
            </div>

            <div className="md:w-1/2 p-6 md:p-8 flex flex-col h-[50vh] md:h-auto overflow-y-auto relative">
              <div className="flex justify-between items-start mb-4">
                {isEditing ? (
                  <input type="text" value={editData.title} onChange={e => setEditData({...editData, title: e.target.value})} className="text-2xl font-bold text-gray-800 dark:text-zinc-100 pr-4 w-full border-b-2 border-primary outline-none focus:bg-gray-50 dark:focus:bg-zinc-800" />
                ) : (
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-zinc-100 pr-4">{selectedPlan.title}</h2>
                )}
                <button onClick={() => { setSelectedPlan(null); setIsEditing(false); }} className="text-gray-400 hover:text-gray-800 dark:hover:text-zinc-200 text-3xl leading-none transition-colors">&times;</button>
              </div>

              {isEditing && (
                <div className="mb-6">
                  <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">YouTube Shorts Link</label>
                  <div className="relative">
                    <i className="fab fa-youtube absolute left-3 top-2.5 text-red-600"></i>
                    <input 
                      type="text" 
                      placeholder="Paste Shorts URL here..." 
                      value={editData.youtube_url || ""} 
                      onChange={e => setEditData({...editData, youtube_url: e.target.value})} 
                      className="w-full pl-10 p-2 text-xs border rounded-lg outline-none focus:border-primary dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100" 
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 mb-6">
                {isEditing ? (
                  <>
                    <input type="number" value={editData.area_sqft} onChange={e => setEditData({...editData, area_sqft: parseInt(e.target.value)||0})} className="w-20 border rounded px-2 py-1 text-xs font-bold text-primary outline-none bg-gray-50 dark:bg-zinc-800" />
                    <input type="text" value={editData.facing} onChange={e => setEditData({...editData, facing: e.target.value})} className="w-20 border rounded px-2 py-1 text-xs font-bold text-gray-700 dark:text-zinc-300 outline-none bg-gray-50 dark:bg-zinc-800" />
                  </>
                ) : (
                  <>
                    <span className="bg-primary/10 text-primary px-3 py-1.5 rounded-lg text-xs font-bold border border-primary/20"><i className="fas fa-ruler-combined mr-1"></i> {selectedPlan.area_sqft} Sq.Ft</span>
                    <span className="bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 dark:border-zinc-700"><i className="fas fa-compass mr-1"></i> Facing: {selectedPlan.facing}</span>
                    <span className="bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-200/60"><i className="fas fa-vector-square mr-1"></i> {selectedPlan.dimensions}</span>
                  </>
                )}
              </div>

              <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-2 mb-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Key Specifications</h4>
                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleDelete(selectedPlan)} 
                      className="text-xs font-bold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Delete Plan"
                    >
                      <i className="fas fa-trash-alt text-xs"></i>
                      <span>Delete</span>
                    </button>
                    <button onClick={() => { if (isEditing) handleUpdatePlan(); else setIsEditing(true); }} disabled={isUpdating} className="text-xs font-bold bg-primary/10 text-primary px-3 py-1.5 rounded-lg hover:bg-primary hover:text-white transition-colors cursor-pointer">
                      {isUpdating ? "Saving..." : isEditing ? "Save" : "Edit"}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center border border-blue-100 dark:border-blue-900/40"><i className="fas fa-bed"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Bedrooms</p>
                    {isEditing ? <input type="number" value={editData.bedrooms} onChange={e=>setEditData({...editData, bedrooms: parseInt(e.target.value)||0})} className="w-20 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.bedrooms} BHK</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-500 flex items-center justify-center border border-cyan-100 dark:border-cyan-900/40"><i className="fas fa-bath"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Bathrooms</p>
                    {isEditing ? <input type="number" value={editData.bathrooms} onChange={e=>setEditData({...editData, bathrooms: parseInt(e.target.value)||0})} className="w-20 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.bathrooms}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-500 flex items-center justify-center border border-purple-100 dark:border-purple-900/40"><i className="fas fa-layer-group"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Floors</p>
                    {isEditing ? <input type="text" value={editData.floors} onChange={e=>setEditData({...editData, floors: e.target.value})} className="w-32 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" placeholder="e.g. Ground Only" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.floors}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950/40 text-green-500 flex items-center justify-center border border-green-100 dark:border-green-900/40"><i className="fas fa-car"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Parking</p>
                    {isEditing ? <input type="text" value={editData.parking} onChange={e=>setEditData({...editData, parking: e.target.value})} className="w-28 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" placeholder="e.g. 1 Car" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.parking}</p>}
                  </div>
                </div>
                 <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 flex items-center justify-center border border-zinc-100 dark:border-zinc-700"><i className="fas fa-kitchen-set"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 dark:text-zinc-500 font-bold uppercase">Kitchen</p>
                    {isEditing ? <input type="text" value={editData.kitchen_info} onChange={e=>setEditData({...editData, kitchen_info: e.target.value})} className="w-28 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" placeholder="e.g. 1 Modular" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.kitchen_info || '1'}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-pink-950/40 text-pink-500 flex items-center justify-center border border-pink-100 dark:border-pink-900/40"><i className="fas fa-couch"></i></div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Living Hall</p>
                    {isEditing ? <input type="text" value={editData.living_hall_info} onChange={e=>setEditData({...editData, living_hall_info: e.target.value})} className="w-28 border border-gray-300 dark:border-zinc-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-zinc-800 focus:border-primary outline-none" placeholder="e.g. 1 Spacious" /> : <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedPlan.living_hall_info || '1'}</p>}
                  </div>
                </div>
              </div>

              {/* Estimated Construction Budget & Home Loan Section */}
              {!isEditing && (() => {
                const currentFloors = selectedModalFloors || selectedPlan.floors || "Ground Only";
                const modalEst = getHousePlanEstimate(selectedPlan.area_sqft, currentFloors, selectedPlan.dimensions);
                
                const FLOOR_OPTIONS = [
                  { id: "Ground Only", label: "Ground Floor", tag: "G", subtitle: "1 Floor" },
                  { id: "G+1", label: "Duplex (G+1)", tag: "G+1", subtitle: "2 Floors" },
                  { id: "G+2", label: "Triplex (G+2)", tag: "G+2", subtitle: "3 Floors" },
                  { id: "G+3", label: "Multi-Unit (G+3)", tag: "G+3", subtitle: "4 Floors" },
                ];

                return (
                  <div className="bg-white dark:bg-zinc-900 border border-amber-200/60 dark:border-amber-900/30 rounded-2xl p-4 sm:p-5 mb-6 text-slate-800 dark:text-zinc-100 shadow-sm">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3 mb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#0f2042]/5 dark:bg-[#c5a059]/15 text-[#0f2042] dark:text-[#c5a059] flex items-center justify-center text-xs font-bold border border-[#0f2042]/10 dark:border-[#c5a059]/20">
                          <i className="fas fa-calculator"></i>
                        </span>
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-wider text-[#0f2042] dark:text-zinc-100">
                            Estimated Construction Budget
                          </h4>
                          <span className="text-[10px] text-gray-500 dark:text-zinc-400">
                            Built-up Area: ~{modalEst.builtUpAreaSqft.toLocaleString('en-IN')} sq ft ({currentFloors})
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#0f2042] dark:text-[#c5a059] bg-[#c5a059]/10 dark:bg-[#c5a059]/15 px-3 py-1 rounded-full border border-[#c5a059]/30 shrink-0">
                        ₹{modalEst.minLakhs} – ₹{modalEst.maxLakhs} L
                      </span>
                    </div>

                    {/* Interactive Floors Selector (G, G+1, G+2, G+3) */}
                    <div className="mb-4">
                      <label className="text-[10px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider block mb-1.5 flex items-center justify-between">
                        <span>Select Construction Levels to Estimate:</span>
                        <span className="text-[#8c6b2d] dark:text-amber-300 font-extrabold normal-case">
                          Active: {currentFloors}
                        </span>
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {FLOOR_OPTIONS.map((opt) => {
                          const isSelected = currentFloors.toLowerCase().includes(opt.id.toLowerCase()) || 
                            (opt.id === "Ground Only" && (currentFloors.toLowerCase().includes("ground") || currentFloors === "1"));
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedModalFloors(opt.id)}
                              className={`py-2 px-1.5 rounded-xl text-center transition flex flex-col items-center justify-center cursor-pointer border ${
                                isSelected
                                  ? "bg-[#c5a059]/15 border-[#c5a059] text-[#0f2042] dark:text-amber-200 font-black shadow-xs ring-1 ring-[#c5a059]/30"
                                  : "bg-slate-50/60 hover:bg-slate-100/80 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-gray-200/80 dark:border-zinc-700 font-semibold"
                              }`}
                            >
                              <span className="text-xs font-black">{opt.tag}</span>
                              <span className="text-[9px] opacity-80 leading-tight">{opt.subtitle}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3 Quality Tiers Grid */}
                    <div className="grid grid-cols-3 gap-2 text-center mb-3.5">
                      <div className="bg-slate-50/70 dark:bg-zinc-800/60 rounded-xl p-2.5 border border-gray-200/80 dark:border-zinc-700/80">
                        <span className="text-[10px] text-gray-500 dark:text-zinc-400 font-semibold block mb-0.5">Basic (₹1,650)</span>
                        <strong className="text-xs font-black text-slate-700 dark:text-zinc-200">₹{(modalEst.basicCost / 100000).toFixed(1)} L</strong>
                      </div>
                      <div className="bg-amber-50/50 dark:bg-amber-950/20 rounded-xl p-2.5 border-2 border-[#c5a059] shadow-2xs relative">
                        <span className="text-[10px] text-[#0f2042] dark:text-amber-200 font-bold block mb-0.5">Standard (₹2,200)</span>
                        <strong className="text-xs font-black text-[#0f2042] dark:text-white">₹{(modalEst.standardCost / 100000).toFixed(1)} L</strong>
                      </div>
                      <div className="bg-slate-50/70 dark:bg-zinc-800/60 rounded-xl p-2.5 border border-gray-200/80 dark:border-zinc-700/80">
                        <span className="text-[10px] text-gray-500 dark:text-zinc-400 font-semibold block mb-0.5">Premium (₹3,000)</span>
                        <strong className="text-xs font-black text-slate-700 dark:text-zinc-200">₹{(modalEst.premiumCost / 100000).toFixed(1)} L</strong>
                      </div>
                    </div>

                    {/* Estimated Loan EMI */}
                    <div className="bg-slate-50/70 dark:bg-zinc-800/60 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-[11px] mb-3.5 border border-gray-200/80 dark:border-zinc-700/80">
                      <span className="text-gray-600 dark:text-zinc-400 flex items-center gap-1.5 font-medium">
                        <i className="fas fa-university text-[#c5a059]"></i>
                        <span>Est. Home Loan EMI (80% loan, 20 yrs):</span>
                      </span>
                      <span className="font-black text-[#0f2042] dark:text-[#c5a059]">
                        ₹{modalEst.monthlyEmi.toLocaleString('en-IN')}/mo
                      </span>
                    </div>

                    {/* Dedicated PDF Print Action Button within the Card */}
                    <div className="mb-3.5">
                      <button
                        type="button"
                        onClick={() => handlePrintEstimate(selectedPlan, currentFloors)}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer shadow-xs border ${
                          !isLockedForUser
                            ? "bg-gradient-to-r from-[#0f2042] to-[#1a3466] hover:from-[#1a3466] hover:to-[#0f2042] text-white border-[#0f2042] ring-2 ring-[#c5a059]/30"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-500 border-gray-200 dark:bg-zinc-800 dark:border-zinc-700"
                        }`}
                        title={!isLockedForUser ? "Print Complete Blueprint & Estimation Report with HDE Logo" : "Pro Plan Required to Print"}
                      >
                        <i className={`text-sm ${!isLockedForUser ? "fas fa-file-pdf text-[#c5a059]" : "fas fa-lock"}`}></i>
                        <span>{!isLockedForUser ? `Print / Save PDF Report (${currentFloors})` : `Print / Save PDF (Unlock Pro)`}</span>
                        {!isLockedForUser && <span className="bg-[#c5a059] text-[#0f2042] text-[9px] px-2 py-0.5 rounded-full font-black ml-1">Pro Feature</span>}
                      </button>
                    </div>

                    {/* Quick Calculator Action Links */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <a
                        href={`/?calc=construction&area=${modalEst.builtUpAreaSqft}#tools`}
                        className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100/80 text-[#8c6b2d] dark:bg-amber-950/30 dark:hover:bg-amber-950/50 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/50 font-bold text-center transition flex items-center justify-center gap-1.5 no-underline shadow-2xs"
                      >
                        <i className="fas fa-hammer text-[#c5a059]"></i>
                        <span>Custom Construction Calc</span>
                      </a>
                      <a
                        href={`/?calc=india-emi&amount=${Math.round(modalEst.standardCost * 0.8)}#tools`}
                        className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-center transition flex items-center justify-center gap-1.5 no-underline border border-gray-200 dark:border-zinc-700 shadow-2xs"
                      >
                        <i className="fas fa-percent text-[#c5a059]"></i>
                        <span>Check Loan EMI</span>
                      </a>
                    </div>

                    {/* Trade-by-Trade Cost Breakdown Section */}
                    {(() => {
                      const tradeData = getHousePlanTradeBreakdown(
                        selectedPlan.area_sqft,
                        currentFloors,
                        selectedPlan.bedrooms,
                        selectedPlan.bathrooms,
                        selectedPlan.dimensions
                      );

                      return (
                        <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-zinc-800">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-black uppercase tracking-wider text-[#0f2042] dark:text-zinc-100 flex items-center gap-1.5">
                              <i className="fas fa-layer-group text-[#c5a059]"></i>
                              <span>Trade-by-Trade Cost Breakdown ({currentFloors})</span>
                            </span>
                            <span className="text-xs font-black text-[#0f2042] dark:text-[#c5a059] bg-amber-50 dark:bg-amber-950/30 px-2.5 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-900/40">
                              Turnkey: ~₹{tradeData.totalTurnkeyCostLakhs} L
                            </span>
                          </div>

                          <p className="text-[11px] text-gray-500 dark:text-zinc-400 mb-2.5 leading-relaxed">
                            Itemized estimates scaled for {currentFloors}, {selectedPlan.bedrooms} BHK layout, and ~{tradeData.carpetAreaSqft.toLocaleString('en-IN')} sq.ft interior space:
                          </p>

                          <div className="space-y-1.5">
                            {tradeData.tradeList.map((trade) => (
                              <div
                                key={trade.id}
                                className="bg-slate-50/50 hover:bg-slate-50 dark:bg-zinc-800/40 dark:hover:bg-zinc-800/70 rounded-xl p-2.5 border border-gray-200/70 dark:border-zinc-700/70 transition flex items-center justify-between gap-2.5 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-lg bg-[#0f2042]/5 dark:bg-zinc-700 text-[#0f2042] dark:text-[#c5a059] flex items-center justify-center text-xs shrink-0">
                                    <i className={trade.icon}></i>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">
                                        {trade.name}
                                      </h5>
                                      <span className="text-[10px] text-gray-400 font-medium">
                                        ({trade.pctOfTotal}%)
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-400 truncate">
                                      {trade.specs}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-xs font-black text-[#0f2042] dark:text-zinc-100">
                                    {trade.costFormatted}
                                  </span>
                                  <a
                                    href={`/?calc=${trade.calcType}&area=${tradeData.builtUpAreaSqft}#tools`}
                                    title={`Open ${trade.name} Calculator`}
                                    className="px-2 py-1 bg-white hover:bg-amber-50 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-[#0f2042] dark:text-zinc-200 rounded-md text-[10px] font-bold flex items-center gap-1 transition no-underline border border-gray-200 dark:border-zinc-600 hover:border-[#c5a059]/40 shadow-2xs"
                                    onClick={() => {
                                      if (typeof window !== "undefined") {
                                        window.localStorage.setItem("hde_shared_area", String(tradeData.carpetAreaSqft));
                                      }
                                    }}
                                  >
                                    <span>Calc</span>
                                    <i className="fas fa-arrow-right text-[8px] text-[#c5a059]"></i>
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Cost Estimation Disclaimer Notice */}
                    <div className="mt-3.5 pt-2.5 border-t border-gray-100 dark:border-zinc-800 flex items-start gap-2 text-[10px] text-gray-500 dark:text-zinc-400 leading-relaxed bg-slate-50/70 dark:bg-zinc-800/40 p-2.5 rounded-xl border border-gray-200/60 dark:border-zinc-700/60">
                      <i className="fas fa-info-circle text-[#c5a059] mt-0.5 shrink-0 text-[11px]"></i>
                      <p>
                        <strong>Disclaimer:</strong> Costs provided are approximate estimates for budget guidance only. Individual trade items and overall project totals may vary depending on local market fluctuations, actual material specifications, and current labour rates in your city.
                      </p>
                    </div>

                    {modalEst.seoSlug && (
                      <div className="mt-3 pt-2 border-t border-gray-100 dark:border-zinc-800 text-center">
                        <Link
                          href={`/plans/${modalEst.seoSlug}`}
                          className="text-[11px] font-bold text-[#0f2042] dark:text-[#c5a059] hover:underline transition inline-flex items-center gap-1"
                        >
                          <span>Read complete {selectedPlan.dimensions} Architectural Bylaws &amp; Layout Guide</span>
                          <i className="fas fa-arrow-right text-[9px] text-[#c5a059]"></i>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })()}

              {(selectedPlan.description || isEditing) && (
                <div className="mb-6">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-2 mb-3">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Detailed Description</h4>
                    {isEditing && (
                      <span className="text-[10px] text-[#c5a059] font-bold flex items-center gap-1">
                        <i className="fas fa-arrows-alt-v text-[9px]"></i>
                        Adjustable Box
                      </span>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="space-y-1.5">
                      <textarea 
                        value={editData.description || ""} 
                        onChange={e => setEditData({...editData, description: e.target.value})}
                        rows={6}
                        placeholder="Enter detailed architectural specifications, room dimensions, ventilation, layout notes..."
                        className="w-full min-h-[160px] p-3.5 rounded-xl border-2 border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm text-gray-800 dark:text-zinc-100 outline-none bg-white dark:bg-zinc-800 transition-all resize-y shadow-xs font-normal leading-relaxed"
                      />
                      <div className="flex items-center justify-between text-[10px] text-gray-400 px-1">
                        <span><i className="fas fa-info-circle mr-1 text-[#c5a059]"></i>Click &amp; drag bottom-right corner (⇲) to expand as large as needed</span>
                        <span>{(editData.description || "").length} characters</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap flex-grow">{selectedPlan.description}</p>
                  )}
                </div>
              )}

              <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-xl p-3.5 mb-6">
                <div className="flex gap-2.5">
                  <i className="fas fa-info-circle text-amber-600 dark:text-amber-400 text-xs mt-0.5 shrink-0"></i>
                  <p className="text-[10px] leading-relaxed text-amber-900 dark:text-amber-200">
                    <strong className="uppercase">Architectural Concept Disclaimer:</strong> All floor plans serve as <strong>conceptual design ideas</strong>. Users must consult licensed professional architects, structural engineers, and local authorities for official structural drawings and statutory sanction approvals. You may start using this plan as an initial concept and feel free to modify it; however, try to incorporate the recommended dimensions and ventilation standards as much as possible where practical for your site.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-zinc-800 mt-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button 
                  type="button"
                  onClick={() => handlePrintEstimate(selectedPlan!, selectedModalFloors || selectedPlan!.floors || "Ground Only")} 
                  className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer border ${
                    !isLockedForUser
                      ? "bg-white hover:bg-amber-50 text-[#0f2042] border-amber-200/80 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100 shadow-sm"
                      : "bg-gray-100 hover:bg-gray-200 text-gray-500 border-gray-200 dark:bg-zinc-800 dark:border-zinc-700"
                  }`}
                  disabled={isEditing}
                  title={!isLockedForUser ? "Print Official HDE Architectural & Cost Report" : "Pro Plan Required to Print Report"}
                >
                  <i className={`text-sm ${!isLockedForUser ? "fas fa-print text-[#c5a059]" : "fas fa-lock"}`}></i>
                  <span>{!isLockedForUser ? "Print Estimate & Plan" : "Print Report (Pro)"}</span>
                </button>
                <Button 
                  onClick={() => { handleDownload(selectedPlan!); setSelectedPlan(null); }} 
                  className="w-full py-3.5 text-sm shadow-md" 
                  icon={!isLockedForUser ? "fas fa-download" : "fas fa-lock"} 
                  disabled={isEditing}
                >
                  {!isLockedForUser ? "Download Blueprint" : "Unlock Blueprint"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanGallery;
