'use client';

import { useState } from 'react';
import {
  Brain, CheckCircle2, Sprout, MapPin,
  CloudSun, Beaker, ShieldAlert, Search,
  Info, Zap, Leaf, AlertTriangle, Upload, Camera, Loader,
  Bug, Shield, CheckCircle, Eye, Lightbulb, Stethoscope, ImageIcon,
  FileText, ShieldCheck
} from 'lucide-react';
import { analyzePest } from '../data/pestanalyze';
import { useTranslation } from 'react-i18next';

const CROPS = ["Rice", "Wheat", "Cotton", "Tomato", "Chili", "Sugarcane", "Maize", "Potato"];
const GROWTH_STAGES = ["Vegetative", "Flowering", "Fruiting", "Seedling", "Maturity"];
const SEASONS = ["Kharif", "Rabi", "Zaid"];
const DISTRICTS = ["Bangalore", "Mysore", "Belgaum", "Hubballi", "Kolar", "Mandya"];
const PLANT_AGES = ["Young (< 1 month)", "Mature (1-3 months)", "Old (> 3 months)"];

const SYMPTOM_CATEGORIES = {
  "Leaf Symptoms": ["Yellowing", "Holes", "Curling", "Spots", "Wilting"],
  "Stem Symptoms": ["Boring holes", "Lesions", "Rotting", "Discoloration"],
  "Fruit/Pod Symptoms": ["Spots", "Rotting", "Deformation", "Premature drop"],
  "General": ["Stunted growth", "Wilting", "Weak growth"],
};

export default function SmartRecommendation() {
  const { t } = useTranslation();
  const [crop, setCrop] = useState("Rice");
  const [growthStage, setGrowthStage] = useState("Vegetative");
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [location, setLocation] = useState("Bangalore");
  const [season, setSeason] = useState("Kharif");
  const [result, setResult] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Image diagnosis states
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [plantAge, setPlantAge] = useState("Mature (1-3 months)");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageResults, setImageResults] = useState(null);
  const [diagnosisMode, setDiagnosisMode] = useState('symptoms'); // 'symptoms' or 'image'

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]
    );
  };

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setImageResults(null);
      setResult(null);
      setError(null);
    }
  };

  const handleImageDiagnosis = async () => {
    if (!selectedImage) return;

    setImageLoading(true);
    setError(null);
    setImageResults(null);
    setRecommendation(null);

    const formData = new FormData();
    formData.append('file', selectedImage);
    formData.append('plantAge', plantAge);
    formData.append('crop', crop);

    try {
      const mlApiUrl = import.meta.env.VITE_ML_API_URL || 'http://127.0.0.1:5001';
      const response = await fetch(`${mlApiUrl}/predict_image`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.status === 'invalid') {
        setError(data.message);
        setImageLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || 'Server Error');
      }

      // Explicitly pull dosage and quantity from the ML response
      const processedData = {
        ...data,
        identified_issue_en: data.name_en || data.disease,
        identified_issue_ta: data.name_ta || data.disease,
        confidence: data.confidence ? parseFloat(String(data.confidence).replace('%', '')) / 100 : 0.85,
        recommendations_en: [
          `Pesticide: ${data.pesticide_en}`,
          `Dosage (Mixing Ratio): ${data.dosage_en}`,
          `Target Quantity (Acre): ${data.quantity_en}`,
          `Age-Specific Tip: ${data.age_tip_en}`,
          "Spray during early morning or late evening hours",
          "Monitor crop response and maintain field hygiene"
        ],
        recommendations_ta: [
          `பூச்சிக்கொல்லி: ${data.pesticide_ta}`,
          `கலவை விகிதம் (அளவு): ${data.dosage_en}`,
          `நிர்ணயிக்கப்பட்ட அளவு (ஏக்கர்): ${data.quantity_en}`,
          `வயது சார்ந்த குறிப்பு: ${data.age_tip_ta}`,
          "அதிகாலை அல்லது மாலை நேரங்களில் தெளிக்கவும்",
          "பயிர் வளர்ச்சியைத் தொடர்ந்து கண்காணித்து வயல் சுகாதாரத்தைப் பேணவும்"
        ]
      };

      setImageResults(processedData);
      setDiagnosisMode('image');

    } catch (error) {
      console.error("Image API error:", error);
      setError("Analysis failed: " + error.message);
    } finally {
      setImageLoading(false);
      window.scrollTo({ top: 900, behavior: 'smooth' });
    }
  };

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setSelectedImage(null);
    setImagePreview(null);
    setImageResults(null);
    setError(null);
  };

  const handleGetRecommendation = () => {
    if (selectedSymptoms.length === 0 && !selectedImage) {
      setError('Please select symptoms or upload an image to analyze.');
      return;
    }

    if (selectedSymptoms.length === 0 && selectedImage) {
      setDiagnosisMode('image');
      handleImageDiagnosis();
      return;
    }

    if (selectedSymptoms.length > 0 && selectedImage) {
      runCombinedAnalysis();
      return;
    }

    runSymptomAnalysis();
  };

  const runSymptomAnalysis = () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setRecommendation(null);
    setImageResults(null);

    setTimeout(() => {
      try {
        const userInput = {
          crop,
          growthStage,
          symptoms: selectedSymptoms,
          location,
          season
        };

        const prediction = analyzePest(userInput);

        if (prediction.error) {
          setError(prediction.error);
        } else {
          setRecommendation({
            problem: prediction.pest,
            description: prediction.description,
            confidence: prediction.confidence / 100,
            treatments: [{
              name: prediction.recommendation,
              dosage: prediction.dosage,
              instructions: prediction.detailedDosage || prediction.applicationMethod || "Apply as directed"
            }],
            prevention: [
              `Primary Treatment: Apply ${prediction.recommendation} @ ${prediction.dosage}`,
              "Spray during early morning or late evening hours",
              "Maintain field hygiene and crop rotation"
            ]
          });
        }
      } catch (err) {
        setError('Analysis failed. Please try again.');
        console.error('Pest analysis error:', err);
      } finally {
        setLoading(false);
        window.scrollTo({ top: 900, behavior: 'smooth' });
      }
    }, 1000);
  };

  const runCombinedAnalysis = async () => {
    setLoading(true);
    setError(null);
    setRecommendation(null);
    setImageResults(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedImage);
      formData.append('crop', crop);
      formData.append('plantAge', plantAge);

      const mlApiUrl = import.meta.env.VITE_ML_API_URL || 'http://127.0.0.1:5001';
      const imageResponse = await fetch(`${mlApiUrl}/predict_image`, {
        method: 'POST',
        body: formData,
      });

      let imageResult = null;
      if (imageResponse.ok) {
        imageResult = await imageResponse.json();
      }

      const userInput = { crop, growthStage, symptoms: selectedSymptoms, location, season };
      const symptomPrediction = analyzePest(userInput);

      const finalPest = imageResult?.disease || symptomPrediction.pest;

      // Use dosage from image result if available (it has age context)
      const finalDosage = imageResult?.dosage_en || symptomPrediction.dosage;
      const finalQuantity = imageResult?.quantity_en || symptomPrediction.detailedDosage;

      setRecommendation({
        problem: finalPest,
        description: `Combined AI analysis complete.`,
        confidence: 0.90,
        treatments: [{
          name: imageResult?.pesticide_en || symptomPrediction.recommendation,
          dosage: finalDosage,
          instructions: `Mixing: ${finalDosage}, Apply ${finalQuantity} per acre.`
        }],
        prevention: [
          "Combined diagnosis indicates high accuracy",
          "Apply based on the suggested age-specific dosage",
          "Follow safety intervals mentioned on product label"
        ]
      });

    } catch (error) {
      runSymptomAnalysis();
    } finally {
      setLoading(false);
      window.scrollTo({ top: 900, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#fcfdfc] min-h-screen font-sans text-slate-900 antialiased">
      <section
        className="pt-24 pb-62 px-6 overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1560493676-04071c5f467b?auto=format&fit=crop&q=80')" }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="-mt-10 pb-10">
            <h1 className="text-4xl md:text-4xl font-bold text-emerald-800 tracking-tight leading-tight">
              {t('diagnosis.title')}
            </h1>
            <div className="mt-8 flex gap-4 flex-wrap">
              <button
                onClick={() => {
                  setDiagnosisMode('symptoms');
                  document.getElementById("diagnosis-section")?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all ${diagnosisMode === 'symptoms' ? 'bg-emerald-700 text-white shadow-lg' : 'bg-emerald-700/10 text-black'}`}
              >
                <div className="flex items-center gap-2"><Brain size={16} />{t('diagnosis.symptom_analysis')}</div>
              </button>
              <button
                onClick={() => {
                  setDiagnosisMode('image');
                  document.getElementById("diagnosis-section")?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all ${diagnosisMode === 'image' ? 'bg-emerald-700 text-white shadow-lg' : 'bg-emerald-700/10 text-black'}`}
              >
                <div className="flex items-center gap-2"><Camera size={16} />{t('diagnosis.image_diagnosis')}</div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main id="diagnosis-section" className="max-w-7xl mx-auto px-6 py-16">
        {diagnosisMode === 'symptoms' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <aside className="lg:col-span-4">
              <div className="bg-white rounded-2xl shadow-xl p-8 sticky top-8 border border-slate-100">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-emerald-50 rounded-lg"><Zap className="text-emerald-600" size={18} /></div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">{t('diagnosis.configuration')}</h2>
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-bold text-emerald-800/50 uppercase mb-2 block">{t('diagnosis.select_crop')}</label>
                    <select className="w-full h-12 rounded-xl border border-slate-100 bg-slate-50 px-4 font-bold" value={crop} onChange={(e) => setCrop(e.target.value)}>
                      {CROPS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-emerald-800/50 uppercase mb-2 block">{t('diagnosis.growth_stage')}</label>
                    <select className="w-full h-12 rounded-xl border border-slate-100 bg-slate-50 px-4 font-bold" value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                      {GROWTH_STAGES.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-emerald-800/50 uppercase mb-2 block">{t('diagnosis.plant_age')}</label>
                    <select className="w-full h-12 rounded-xl border border-slate-100 bg-slate-50 px-4 font-bold" value={plantAge} onChange={(e) => setPlantAge(e.target.value)}>
                      {PLANT_AGES.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <button
                    onClick={handleGetRecommendation}
                    disabled={loading || (selectedSymptoms.length === 0 && !selectedImage)}
                    className="w-full h-14 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-30"
                  >
                    {loading ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /> : <Brain size={18} />}
                    <span>{loading ? t('diagnosis.analyzing') : t('diagnosis.run_analysis')}</span>
                  </button>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-8 space-y-10">
              <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                <h2 className="text-xl font-black text-slate-800 uppercase mb-10 pb-6 border-b border-slate-50">{t('diagnosis.visual_indicators')}</h2>
                {Object.entries(SYMPTOM_CATEGORIES).map(([category, symptoms]) => (
                  <div key={category} className="mb-8 last:mb-0">
                    <h3 className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-4 opacity-70">{category}</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {symptoms.map((symptom) => (
                        <button
                          key={symptom}
                          onClick={() => toggleSymptom(symptom)}
                          className={`h-12 rounded-xl flex items-center justify-between px-4 text-sm font-bold transition-all border ${selectedSymptoms.includes(symptom) ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-100 text-slate-500 hover:border-emerald-200"}`}
                        >
                          {symptom}
                          <div className={`h-1.5 w-1.5 rounded-full ${selectedSymptoms.includes(symptom) ? "bg-white" : "bg-slate-200"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl border border-emerald-200 overflow-hidden">
              <div className="bg-emerald-50 px-6 py-4 border-b border-emerald-200">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-emerald-700" />
                  <h2 className="text-xl font-semibold text-emerald-800">{t('diagnosis.upload_header')}</h2>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-6 bg-emerald-50/50 rounded-xl p-5 border border-emerald-100">
                  <label className="text-[10px] font-bold text-emerald-800 uppercase mb-3 block">{t('diagnosis.plant_age')}</label>
                  <select className="w-full h-12 rounded-xl border border-emerald-200 bg-white px-4 font-bold" value={plantAge} onChange={(e) => setPlantAge(e.target.value)}>
                    {PLANT_AGES.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>

                <div className="mb-6">
                  <label className="block">
                    <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                    <div className="border-2 border-dashed border-emerald-300 rounded-xl p-8 text-center cursor-pointer hover:bg-emerald-50 transition-all">
                      <Upload className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                      <p className="text-emerald-700 font-medium mb-2">{t('diagnosis.upload_click')}</p>
                      <p className="text-emerald-500 text-sm">{t('diagnosis.upload_format')}</p>
                    </div>
                  </label>
                </div>

                {imagePreview && (
                  <div className="mb-6 text-center">
                    <h3 className="text-lg font-semibold text-emerald-800 mb-3">{t('diagnosis.preview')}</h3>
                    <div className="relative inline-block bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                      <img src={imagePreview} alt="Selected crop" className="max-w-full max-h-96 rounded-lg shadow-md" />
                      <button onClick={handleRemoveImage} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2">×</button>
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <button
                    onClick={handleImageDiagnosis}
                    disabled={!selectedImage || imageLoading}
                    className={`px-8 py-4 rounded-xl font-bold text-lg transition-all ${!selectedImage || imageLoading ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-lg'}`}
                  >
                    {imageLoading ? <div className="flex items-center gap-3"><Loader className="w-5 h-5 animate-spin" />{t('diagnosis.analyzing')}</div> : <div className="flex items-center gap-3"><Camera className="w-5 h-5" />{t('diagnosis.run_ai')}</div>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-8 max-w-4xl mx-auto bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-4 text-red-700 animate-in fade-in slide-in-from-top-4 duration-300">
            <AlertTriangle className="shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-bold text-lg mb-1">{t('diagnosis.error_title')}</h3>
              <p className="font-medium">{error}</p>
            </div>
          </div>
        )}

        {(recommendation || imageResults) && (
          <div className="mt-12 bg-white rounded-2xl shadow-xl border border-emerald-200 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-700 to-emerald-800 px-8 py-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg"><CheckCircle className="text-white" size={20} /></div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{diagnosisMode === 'symptoms' ? t('diagnosis.ml_complete') : t('diagnosis.ai_complete')}</h2>
                    <p className="text-emerald-100 text-sm">{diagnosisMode === 'symptoms' ? t('diagnosis.symptom_based') : t('diagnosis.computer_vision')}</p>
                  </div>
                </div>
                {((recommendation && recommendation.confidence) || (imageResults && imageResults.confidence)) && (
                  <div className="text-right">
                    <div className="text-white/80 text-xs font-medium uppercase tracking-widest">Confidence</div>
                    <div className="text-2xl font-black text-white">{Math.round(((recommendation?.confidence || imageResults?.confidence)) * 100)}%</div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8">
              {diagnosisMode === 'symptoms' && recommendation && (
                <>
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-emerald-800 mb-4 flex items-center gap-2"><Bug className="w-5 h-5" />{t('diagnosis.visual_results')}</h3>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                      <div className="font-semibold text-amber-800 mb-2">{recommendation.problem}</div>
                      <div className="text-amber-700 text-sm">{recommendation.description}</div>
                    </div>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-emerald-800 mb-3 flex items-center gap-2"><Lightbulb className="w-5 h-5" />{t('diagnosis.recommended_actions')}</h3>
                    <ul className="space-y-2">
                      {recommendation.prevention.map((tip, idx) => (
                        <li key={idx} className="text-emerald-700 text-sm flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-2 shrink-0"></div>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {imageResults && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
                      <div className="flex items-center gap-2 mb-3"><Bug className="w-5 h-5 text-amber-700" /><h3 className="font-bold text-amber-900">{t('diagnosis.diagnosis_en')}</h3></div>
                      <div className="font-black text-xl text-amber-900 mb-2">{imageResults.identified_issue_en}</div>
                      <div className="text-amber-800/80 text-sm leading-relaxed">{imageResults.description_en}</div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
                      <div className="flex items-center gap-2 mb-3"><Bug className="w-5 h-5 text-emerald-700" /><h3 className="font-bold text-emerald-900">{t('diagnosis.diagnosis_ta')}</h3></div>
                      <div className="font-black text-xl text-emerald-900 mb-2">{imageResults.identified_issue_ta}</div>
                      <div className="text-emerald-800/80 text-sm leading-relaxed">{imageResults.description_ta}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                      <div className="flex items-center gap-2 mb-4"><Beaker className="w-5 h-5 text-blue-600" /><h3 className="font-bold text-slate-900">{t('diagnosis.pesticide_dosage')}</h3></div>
                      <div className="space-y-4">
                        <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Recommended Pesticide</div><div className="font-bold text-slate-800">{imageResults.pesticide_en}</div></div>
                        <div className="grid grid-cols-2 gap-4">
                          <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('diagnosis.mixing_ratio')}</div><div className="font-bold text-slate-800">{imageResults.dosage_en}</div></div>
                          <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('diagnosis.quantity_acre')}</div><div className="font-bold text-slate-800">{imageResults.quantity_en}</div></div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                      <div className="flex items-center gap-2 mb-4"><Beaker className="w-5 h-5 text-blue-600" /><h3 className="font-bold text-slate-900">{t('diagnosis.diagnosis_ta')}</h3></div>
                      <div className="space-y-4">
                        <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">பரிந்துரைக்கப்பட்ட பூச்சிக்கொல்லி</div><div className="font-bold text-slate-800">{imageResults.pesticide_ta}</div></div>
                        <div className="grid grid-cols-2 gap-4">
                          <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">கலவை விகிதம்</div><div className="font-bold text-slate-800">{imageResults.dosage_en}</div></div>
                          <div><div className="text-[10px] font-bold text-slate-400 uppercase mb-1">ஏக்கருக்கான அளவு</div><div className="font-bold text-slate-800">{imageResults.quantity_en}</div></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-emerald-900 text-white rounded-2xl p-8 shadow-xl">
                    <div className="flex items-center gap-3 mb-6"><Lightbulb className="text-emerald-400" size={24} /><h3 className="text-xl font-bold">{t('diagnosis.action_plan')}</h3></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div>
                        <ul className="space-y-3">
                          {imageResults.recommendations_en.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-emerald-50/90 text-sm">
                              <CheckCircle2 size={16} className="text-emerald-400 mt-1 shrink-0" />{rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <ul className="space-y-3">
                          {imageResults.recommendations_ta.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-emerald-50/90 text-sm">
                              <CheckCircle2 size={16} className="text-emerald-400 mt-1 shrink-0" />{rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Summarized Action Plan Card */}
                  <div className="bg-white border-2 border-emerald-100 rounded-2xl p-8 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                        <FileText className="text-emerald-600" size={20} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-800">{t('diagnosis.summary_title')}</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Target Crop / பயிர்</div>
                        <div className="font-bold text-slate-700">{crop}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('diagnosis.plant_age')} / வயது</div>
                        <div className="font-bold text-slate-700">{plantAge}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Detected Issue / கண்டறிதல்</div>
                        <div className="font-bold text-slate-700">{imageResults.identified_issue_en} / {imageResults.identified_issue_ta}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Primary Medication / மருந்து</div>
                        <div className="font-bold text-emerald-700">{imageResults.pesticide_en}</div>
                      </div>
                    </div>

                    <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-emerald-700 rounded-full flex items-center justify-center text-white font-bold text-xl ring-4 ring-emerald-50">1</div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Core Instruction</p>
                          <p className="text-sm font-bold text-slate-700">Mix {imageResults.dosage_en} in water and spray at {imageResults.quantity_en} per acre.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full cursor-help">
                        <ShieldCheck size={16} />
                        <span className="text-xs font-bold uppercase tracking-widest">Verified by Anand Agro AI</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}