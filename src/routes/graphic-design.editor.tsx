// src/routes/graphic-design.editor.tsx

import { createFileRoute, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import {
  ArrowRight,
  Type,
  Square,
  Circle as CircleIcon,
  Triangle as TriangleIcon,
  Minus,
  ImagePlus,
  Layers,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  ChevronDown,
  Download,
  Save,
  Loader2,
  Palette
} from "lucide-react";

export const Route = createFileRoute("/graphic-design/editor")({
  validateSearch: (search: Record<string, unknown>): { project?: string; template?: string } => ({
    project: (search.project as string) || undefined,
    template: (search.template as string) || undefined,
  }),
  component: EditorPage,
});

const CANVAS_PRESETS = [
  { key: "logo", label: "لوجو / شعار", w: 800, h: 800 },
  { key: "cover", label: "غلاف سوشيال ميديا", w: 1200, h: 630 },
  { key: "business_card", label: "كرت عمل", w: 1050, h: 600 },
  { key: "ad", label: "إعلان (ستوري)", w: 1080, h: 1920 },
  { key: "poster", label: "بوستر", w: 1080, h: 1350 },
];

const FONT_FAMILIES = [
  "Cairo", "Tajawal", "Almarai", "Rubik", "Inter", "Poppins", "Playfair Display",
];

// خصائص إضافية لازم تتحفظ مع التصميم (القفل)
const EXTRA_PROPS = ["lockMovementX", "lockMovementY", "lockScalingX", "lockScalingY", "lockRotation"];

interface LayerMeta {
  id: string;
  index: number;
  name: string;
  locked: boolean;
  visible: boolean;
}

function EditorPage() {
  const { project: projectId, template: templateListingId } = useSearch({ from: "/graphic-design/editor" });
  const { user } = useAuth();

  // نستخدم any هنا لتجنب استيراد أنواع fabric التي قد تسبب مشاكل أثناء البناء
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const fabricCanvasRef = useRef<any>(null);
  const fabricModuleRef = useRef<any>(null);
  // رقم المشروع المفتوح حالياً (عشان الحفظ يحدّث نفس المشروع ومايعملش نسخ)
  const savedIdRef = useRef<string | undefined>(undefined);

  const [preset, setPreset] = useState(CANVAS_PRESETS[0]);
  const [layers, setLayers] = useState<LayerMeta[]>([]);
  const [selectedOpacity, setSelectedOpacity] = useState(1);
  const [selectedColor, setSelectedColor] = useState("#000000");
  const [hasSelection, setHasSelection] = useState(false);
  const [title, setTitle] = useState("تصميم بدون عنوان");
  const [saving, setSaving] = useState(false);
  const [loadingDesign, setLoadingDesign] = useState(false);
  const [isFabricLoaded, setIsFabricLoaded] = useState(false);
  const [initError, setInitError] = useState(false);

  const busy = !isFabricLoaded || loadingDesign;

  // 1. تحميل خطوط Google Fonts
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=" +
      FONT_FAMILIES.map((f) => f.replace(/ /g, "+")).join("&family=") +
      "&display=swap";
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  const refreshLayers = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    setLayers(
      canvas.getObjects().map((o: any, i: number) => ({
        id: o.__id || String(i),
        index: i,
        name: o.__name || o.type || `عنصر ${i + 1}`,
        locked: !!o.lockMovementX,
        visible: o.visible !== false,
      })).reverse()
    );
  }, []);

  const updateSelectionData = (canvas: any) => {
    setHasSelection(true);
    const obj = canvas.getActiveObject();
    if (obj) {
      setSelectedOpacity(obj.opacity ?? 1);
      const color = obj.type === "line" ? obj.stroke : obj.fill;
      setSelectedColor(typeof color === "string" ? color : "#000000");
    }
  };

  // 2. تهيئة Fabric مرة واحدة فقط داخل المتصفح
  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let canvasInstance: any;

    import("fabric/dist/fabric.min.js")
      .then((module: any) => {
        if (cancelled || !canvasElRef.current) return;

        const fabric = module.fabric ?? module.default?.fabric ?? module.default ?? module;
        fabricModuleRef.current = fabric;

        canvasInstance = new fabric.Canvas(canvasElRef.current, {
          width: CANVAS_PRESETS[0].w,
          height: CANVAS_PRESETS[0].h,
          backgroundColor: "#ffffff",
          preserveObjectStacking: true,
        });
        fabricCanvasRef.current = canvasInstance;

        canvasInstance.on("object:added", refreshLayers);
        canvasInstance.on("object:removed", refreshLayers);
        canvasInstance.on("object:modified", refreshLayers);
        canvasInstance.on("selection:created", () => updateSelectionData(canvasInstance));
        canvasInstance.on("selection:updated", () => updateSelectionData(canvasInstance));
        canvasInstance.on("selection:cleared", () => setHasSelection(false));

        setIsFabricLoaded(true);
      })
      .catch((err) => {
        console.error("Fabric init failed:", err);
        if (!cancelled) setInitError(true);
      });

    return () => {
      cancelled = true;
      fabricCanvasRef.current = null;
      canvasInstance?.dispose();
    };
  }, [refreshLayers]);

  // 3. تغيير المقاس من غير ما نمسح التصميم + تصغير العرض ليناسب الشاشة
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !isFabricLoaded) return;

    const fit = () => {
      const area = workspaceRef.current;
      if (!area) return;
      const scale = Math.min(1, (area.clientWidth - 64) / preset.w, (area.clientHeight - 64) / preset.h);
      const safeScale = Math.max(scale, 0.1);
      canvas.setDimensions(
        { width: `${preset.w * safeScale}px`, height: `${preset.h * safeScale}px` },
        { cssOnly: true }
      );
      canvas.calcOffset();
    };

    canvas.setDimensions({ width: preset.w, height: preset.h });
    fit();
    canvas.renderAll();

    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [preset.w, preset.h, isFabricLoaded]);

  // 4. تحميل المشاريع المحفوظة والقوالب
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !isFabricLoaded) return;
    // المشروع ده اتحفظ للتو ومفتوح بالفعل
    if (projectId && projectId === savedIdRef.current) return;

    let cancelled = false;
    savedIdRef.current = undefined;

    const showDesign = (proj: any) =>
      new Promise<void>((resolve) => {
        setPreset({ key: "custom", label: "مخصص", w: proj.width, h: proj.height });
        canvas.loadFromJSON(proj.canvas_json, () => {
          canvas.renderAll();
          refreshLayers();
          resolve();
        });
      });

    async function loadExisting() {
      if (!projectId && !templateListingId) return;
      setLoadingDesign(true);
      try {
        let id = projectId;
        if (!id) {
          const { data: listing, error } = await supabase.from("gd_listings").select("project_id").eq("id", templateListingId!).single();
          if (error || !listing?.project_id) throw error ?? new Error("Template not found");
          id = listing.project_id as string;
        }
        const { data: proj, error } = await supabase.from("gd_projects").select("*").eq("id", id!).single();
        if (error || !proj) throw error ?? new Error("Project not found");
        if (cancelled) return;

        setTitle(projectId ? proj.title : `${proj.title} (نسخة)`);
        await showDesign(proj);
        if (!cancelled) savedIdRef.current = projectId;
      } catch (e) {
        console.error(e);
        if (!cancelled) alert("مقدرناش نفتح التصميم ده.");
      } finally {
        if (!cancelled) setLoadingDesign(false);
      }
    }
    loadExisting();

    return () => {
      cancelled = true;
    };
  }, [projectId, templateListingId, isFabricLoaded, refreshLayers]);

  // أدوات الإضافة
  const addText = useCallback(() => {
    const fabric = fabricModuleRef.current;
    const canvas = fabricCanvasRef.current;
    if (!fabric || !canvas) return;

    const text = new fabric.Textbox("اكتب نصك هنا", {
      left: canvas.width / 2 - 150,
      top: canvas.height / 2 - 20,
      fontSize: 42,
      fontFamily: FONT_FAMILIES[0],
      fill: "#111111",
      width: 300,
      textAlign: "center",
      direction: "rtl",
    });
    canvas.add(text);
    canvas.setActiveObject(text);
  }, []);

  const addShape = useCallback((shapeType: "rect" | "circle" | "triangle" | "line") => {
    const fabric = fabricModuleRef.current;
    const canvas = fabricCanvasRef.current;
    if (!fabric || !canvas) return;

    let obj;
    const common = {
      left: canvas.width / 2 - 75,
      top: canvas.height / 2 - 75,
      fill: "#ef4444",
      width: 150,
      height: 150,
      rx: shapeType === "rect" ? 10 : 0, // حواف ناعمة للمربع
      ry: shapeType === "rect" ? 10 : 0
    };

    if (shapeType === "rect") obj = new fabric.Rect(common);
    if (shapeType === "circle") obj = new fabric.Circle({ ...common, radius: 75 });
    if (shapeType === "triangle") obj = new fabric.Triangle(common);
    if (shapeType === "line") obj = new fabric.Line([50, 50, 250, 50], { left: canvas.width / 2 - 100, top: canvas.height / 2, stroke: "#ef4444", strokeWidth: 8 });

    if (obj) {
      canvas.add(obj);
      canvas.setActiveObject(obj);
    }
  }, []);

  // الصورة تتقرأ كـ data URL عشان تفضل موجودة بعد الحفظ (رابط blob بيموت)
  const uploadImage = useCallback((file: File) => {
    const fabric = fabricModuleRef.current;
    const canvas = fabricCanvasRef.current;
    if (!fabric || !canvas) return;

    const reader = new FileReader();
    reader.onload = () => {
      fabric.Image.fromURL(reader.result as string, (img: any) => {
        img.scaleToWidth(Math.min(300, canvas.width - 40));
        img.set({ left: canvas.width / 2 - img.getScaledWidth() / 2, top: canvas.height / 2 - img.getScaledHeight() / 2 });
        canvas.add(img);
        canvas.setActiveObject(img);
      });
    };
    reader.readAsDataURL(file);
  }, []);

  // تعديل الخصائص
  const applyColor = (color: string) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getActiveObject();
    if (obj && canvas) {
      if (obj.type === "line") obj.set("stroke", color);
      else obj.set("fill", color);
      canvas.renderAll();
      setSelectedColor(color);
    }
  };

  const applyOpacity = (val: number) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getActiveObject();
    if (obj && canvas) {
      obj.set("opacity", val);
      canvas.renderAll();
      setSelectedOpacity(val);
    }
  };

  const setFontFamily = async (font: string) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!obj || obj.type !== "textbox") return;

    // نستنى الخط يحمّل قبل الرسم
    await document.fonts.load(`42px "${font}"`, obj.text).catch(() => {});
    fabricModuleRef.current?.util.clearFabricFontCache(font);
    obj.set("fontFamily", font);
    obj.initDimensions();
    canvas.requestRenderAll();
  };

  // التحكم بالطبقات
  const executeCanvasCommand = (command: string) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!obj || !canvas) return;

    switch (command) {
      case "forward": canvas.bringForward(obj); break;
      case "backward": canvas.sendBackwards(obj); break;
      case "delete": canvas.remove(obj); canvas.discardActiveObject(); break;
      case "toggleLock": {
        const locked = !!obj.lockMovementX;
        obj.set({ lockMovementX: !locked, lockMovementY: !locked, lockScalingX: !locked, lockScalingY: !locked, lockRotation: !locked });
        break;
      }
      case "toggleVisible":
        obj.set({ visible: obj.visible === false });
        canvas.discardActiveObject();
        break;
    }
    canvas.renderAll();
    refreshLayers();
  };

  const selectLayer = (index: number) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getObjects()[index];
    if (!obj || obj.visible === false) return;
    canvas.setActiveObject(obj);
    canvas.renderAll();
  };

  const toggleLayerVisibility = (index: number) => {
    const canvas = fabricCanvasRef.current;
    const obj = canvas?.getObjects()[index];
    if (!obj) return;
    obj.set({ visible: obj.visible === false });
    canvas.discardActiveObject();
    canvas.renderAll();
    refreshLayers();
  };

  // التصدير
  const exportImage = (format: "png" | "jpeg", ext: string) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({ format, multiplier: 2, quality: 0.95 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${title}.${ext}`;
    a.click();
  };

  const exportPDF = async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    // تحميل jsPDF ديناميكياً لتجنب مشاكل السيرفر
    const { default: jsPDF } = await import("jspdf");

    const dataUrl = canvas.toDataURL({ format: "png", multiplier: 2 });
    const pdf = new jsPDF({
      orientation: canvas.width > canvas.height ? "landscape" : "portrait",
      unit: "px",
      format: [canvas.width, canvas.height],
    });
    pdf.addImage(dataUrl, "PNG", 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
    pdf.save(`${title}.pdf`);
  };

  // الحفظ
  const saveProject = async () => {
    if (!user) {
      alert("سجّل دخولك الأول عشان تقدر تحفظ تصميمك بكل سهولة!");
      return;
    }
    const canvas = fabricCanvasRef.current;
    if (!canvas || busy) return;

    setSaving(true);
    try {
      const payload = {
        title,
        canvas_json: canvas.toJSON(EXTRA_PROPS),
        width: preset.w,
        height: preset.h,
        thumbnail_url: canvas.toDataURL({ format: "png", multiplier: 0.3 }),
      };

      if (savedIdRef.current) {
        const { error } = await supabase
          .from("gd_projects")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", savedIdRef.current)
          .select("id")
          .single();
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("gd_projects")
          .insert({ owner_id: user.id, ...payload })
          .select("id")
          .single();
        if (error || !data) throw error ?? new Error("Insert failed");
        savedIdRef.current = data.id;
        window.history.replaceState(window.history.state, "", `/graphic-design/editor?project=${data.id}`);
      }
      alert("تم حفظ التصميم بنجاح! ✅");
    } catch (e) {
      console.error(e);
      alert("حصل خطأ أثناء الحفظ، يرجى المحاولة مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-neutral-950 font-sans text-white overflow-hidden">
      {/* 🚀 الشريط العلوي (Top Bar) */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-neutral-900/50 px-6 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <Link to="/graphic-design" className="group flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-white">
            <ArrowRight className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            الرئيسية
          </Link>
          <div className="h-6 w-px bg-white/10" />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="اسم التصميم..."
            className="w-48 rounded-md bg-transparent px-2 py-1 text-base font-bold text-white outline-none transition-all focus:bg-white/5 focus:ring-2 focus:ring-red-500/50"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            className="rounded-lg border border-white/10 bg-neutral-800 px-3 py-2 text-sm font-medium text-white outline-none transition-colors hover:bg-neutral-700"
            value={preset.key}
            onChange={(e) => {
              const next = CANVAS_PRESETS.find((p) => p.key === e.target.value);
              if (next) setPreset(next);
            }}
          >
            {preset.key === "custom" && (
              <option value="custom">مخصص ({preset.w}×{preset.h})</option>
            )}
            {CANVAS_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} ({p.w}×{p.h})
              </option>
            ))}
          </select>

          <div className="relative group">
            <button className="flex items-center gap-2 rounded-lg border border-white/10 bg-neutral-800 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-neutral-700">
              <Download className="h-4 w-4" /> تصدير
            </button>
            {/* pt-2 بدل mt-2 عشان القائمة ماتختفيش وانت بتنزل بالماوس */}
            <div className="absolute left-0 top-full z-50 hidden pt-2 group-hover:block group-focus-within:block">
              <div className="flex w-36 flex-col overflow-hidden rounded-xl border border-white/10 bg-neutral-800 shadow-xl">
                <button onClick={() => exportImage('png', 'png')} className="px-4 py-2.5 text-right text-sm font-medium hover:bg-white/10 hover:text-red-400 transition-colors">صورة PNG</button>
                <button onClick={() => exportImage('jpeg', 'jpg')} className="px-4 py-2.5 text-right text-sm font-medium hover:bg-white/10 hover:text-red-400 transition-colors">صورة JPG</button>
                <div className="h-px w-full bg-white/10" />
                <button onClick={exportPDF} className="px-4 py-2.5 text-right text-sm font-medium hover:bg-white/10 hover:text-red-400 transition-colors">ملف PDF</button>
              </div>
            </div>
          </div>

          <button
            onClick={saveProject}
            disabled={saving || busy}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-red-500 px-6 py-2 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition-all hover:scale-105 hover:from-red-500 hover:to-red-400 disabled:pointer-events-none disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            حفظ التصميم
          </button>
        </div>
      </header>

      {/* 🎨 منطقة العمل (Workspace) */}
      <div className="flex flex-1 overflow-hidden">

        {/* شريط الأدوات الأيسر (Toolbar) */}
        <aside className="flex w-20 flex-col items-center gap-4 border-l border-white/10 bg-neutral-900/30 py-6 overflow-y-auto custom-scrollbar">
          <ToolBtn icon={Type} label="نص" onClick={addText} />
          <div className="h-px w-8 bg-white/10 my-1" />
          <ToolBtn icon={Square} label="مربع" onClick={() => addShape("rect")} />
          <ToolBtn icon={CircleIcon} label="دائرة" onClick={() => addShape("circle")} />
          <ToolBtn icon={TriangleIcon} label="مثلث" onClick={() => addShape("triangle")} />
          <ToolBtn icon={Minus} label="خط" onClick={() => addShape("line")} />
          <div className="h-px w-8 bg-white/10 my-1" />

          <label className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-3 text-white/50 transition-all hover:bg-white/5 hover:text-red-400">
            <ImagePlus className="h-6 w-6 transition-transform group-hover:scale-110" />
            <span className="text-[10px] font-bold">صورة</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  uploadImage(e.target.files[0]);
                  e.target.value = ''; // Reset input
                }
              }}
            />
          </label>
        </aside>

        {/* لوحة الرسم (Canvas Area) */}
        <main ref={workspaceRef} className="relative flex flex-1 items-center justify-center bg-neutral-950 p-8 overflow-hidden">
          {/* نمط المربعات لتمثيل الشفافية (Checkerboard background) */}
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px' }} />

          {/* الـ canvas لازم يفضل موجود في الصفحة دايماً */}
          <div dir="ltr" className={`relative z-10 shadow-2xl shadow-black/50 ring-1 ring-white/10 ${isFabricLoaded ? "" : "invisible"}`}>
            <canvas ref={canvasElRef} className="rounded-sm" />
          </div>

          {/* شاشة التحميل طبقة فوق الـ canvas */}
          {(busy || initError) && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-neutral-950/80">
              {initError ? (
                <p className="text-sm font-medium text-red-400">حصلت مشكلة في تحميل المحرر، حدّث الصفحة.</p>
              ) : (
                <>
                  <Loader2 className="h-10 w-10 animate-spin text-red-500" />
                  <p className="text-sm font-medium text-white/60">جاري تجهيز مساحة العمل...</p>
                </>
              )}
            </div>
          )}
        </main>

        {/* اللوحة الجانبية اليمنى (Properties & Layers) */}
        <aside className="flex w-72 flex-col border-r border-white/10 bg-neutral-900/30 overflow-y-auto">

          {/* خصائص العنصر المحدد */}
          <div className={`flex flex-col gap-5 p-5 border-b border-white/10 transition-opacity duration-300 ${hasSelection ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
            <h3 className="text-xs font-black tracking-wider text-white/40 uppercase">خصائص العنصر</h3>

            <div className="space-y-4">
              {/* اختيار الخط */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-white/60">نوع الخط (للنصوص)</label>
                <select
                  className="w-full rounded-lg border border-white/10 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-red-500/50"
                  onChange={(e) => setFontFamily(e.target.value)}
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
                  ))}
                </select>
              </div>

              {/* اختيار اللون */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-white/60 flex items-center gap-1.5"><Palette className="w-3 h-3"/> لون العنصر</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={selectedColor}
                    onChange={(e) => applyColor(e.target.value)}
                    className="h-8 w-14 cursor-pointer rounded bg-transparent outline-none"
                  />
                  <span className="text-xs font-mono text-white/70 uppercase">{selectedColor}</span>
                </div>
              </div>

              {/* الشفافية */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-white/60">
                  <label>الشفافية</label>
                  <span>{Math.round(selectedOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedOpacity}
                  onChange={(e) => applyOpacity(Number(e.target.value))}
                  className="w-full accent-red-500"
                />
              </div>

              {/* أزرار التحكم */}
              <div className="grid grid-cols-5 gap-2 pt-2">
                <IconBtn icon={ChevronUp} onClick={() => executeCanvasCommand('forward')} title="إحضار للأمام" />
                <IconBtn icon={ChevronDown} onClick={() => executeCanvasCommand('backward')} title="إرسال للخلف" />
                <IconBtn icon={Lock} onClick={() => executeCanvasCommand('toggleLock')} title="قفل/فتح التعديل" />
                <IconBtn icon={EyeOff} onClick={() => executeCanvasCommand('toggleVisible')} title="إخفاء مؤقت" />
                <IconBtn icon={Trash2} onClick={() => executeCanvasCommand('delete')} title="حذف العنصر" danger />
              </div>
            </div>
          </div>

          {/* مدير الطبقات (Layers) */}
          <div className="flex flex-1 flex-col p-5">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-black tracking-wider text-white/40 uppercase">
              <Layers className="h-4 w-4" />
              الطبقات ({layers.length})
            </h3>

            <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar pr-1">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  onClick={() => selectLayer(layer.index)}
                  className="group flex cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-white/5 px-3 py-2.5 text-xs transition-colors hover:border-white/10 hover:bg-white/10"
                >
                  <span className="truncate pr-2 font-medium text-white/80">{layer.name}</span>
                  <div className="flex gap-2 text-white/30">
                    {layer.locked && <Lock className="h-3.5 w-3.5 text-amber-500/70" />}
                    <button
                      type="button"
                      title="إظهار/إخفاء"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerVisibility(layer.index);
                      }}
                    >
                      {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              ))}

              {layers.length === 0 && (
                <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-white/10 bg-white/5">
                  <p className="text-[11px] font-medium text-white/30">مساحة العمل فارغة</p>
                </div>
              )}
            </div>
          </div>

        </aside>
      </div>
    </div>
  );
}

// مكونات الأزرار المساعدة (Components)
function ToolBtn({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full flex-col items-center gap-1.5 rounded-xl py-3 text-white/50 transition-all hover:bg-white/5 hover:text-red-400 active:scale-95"
    >
      <Icon className="h-6 w-6 transition-transform group-hover:scale-110" />
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

function IconBtn({ icon: Icon, onClick, title, danger }: { icon: any; onClick: () => void; title: string; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`flex aspect-square items-center justify-center rounded-lg border transition-all active:scale-95
        ${danger
          ? "border-red-500/20 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white"
          : "border-white/10 bg-white/5 text-white/70 hover:bg-white/20 hover:text-white"
        }`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
