import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, 
  ArrowRightIcon,
  CheckIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  CloudArrowUpIcon
} from '@heroicons/react/24/outline';

// Components
import Stepper from '../components/ui/Stepper';
import { ConnectivityProvider, StatusIndicators, OfflineBanner, useConnectivity } from '../components/ui/ConnectivityIndicators';
import ConsentBanner from '../components/ui/ConsentBanner';
import ErrorScreen, { InlineError } from '../components/ui/ErrorScreens';
import ComplaintPreview from '../components/ui/ComplaintPreview';
import ComplaintSuccess from '../components/ui/ComplaintSuccess';
import CameraCapture from '../components/CameraCapture';
import LocationCapture from '../components/LocationCapture';
import CategorySelector from '../components/CategorySelector';
import DuplicateWarningModal from '../components/DuplicateWarningModal';
import LanguageSelector from '../components/LanguageSelector';

// Services & Utils
import { complaintApi } from '../services/api';
import { compressDataUrl } from '../utils/imageCompression';
import { saveDraftComplaint, getDraftComplaint, clearDraftComplaint } from '../utils/offlineStorage';
import { useToastStore, useSettingsStore } from '../store';

// Step content components
function CaptureStep({ image, onCapture, onRetake, error, onRetry }) {
  const { t } = useTranslation();

  if (error) {
    return (
      <ErrorScreen
        type="camera_denied"
        onRetry={onRetry}
        onCancel={() => {}}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {t('capture_issue_photo')}
        </h2>
        <p className="text-gray-600 text-sm">
          {t('capture_instruction')}
        </p>
      </div>

      {image ? (
        <div className="space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 relative">
            <img src={image} alt={t('captured')} className="w-full h-full object-cover" />
            <div className="absolute bottom-3 right-3 px-3 py-1.5 bg-green-500 text-white rounded-full text-sm flex items-center gap-1">
              <CheckIcon className="w-4 h-4" />
              {t('photo_captured')}
            </div>
          </div>
          <button
            onClick={onRetake}
            className="w-full py-3 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition"
          >
            {t('retake_photo')}
          </button>
        </div>
      ) : (
        <CameraCapture onCapture={onCapture} />
      )}
    </div>
  );
}

function LocationStep({ location, onLocationUpdate, error, onRetry }) {
  const { t } = useTranslation();
  const { setGpsAccuracy, setGpsStatus } = useConnectivity();

  const handleLocationChange = (loc) => {
    onLocationUpdate(loc);
    if (loc?.accuracy) {
      setGpsAccuracy(loc.accuracy);
      setGpsStatus('success');
    }
  };

  if (error) {
    return (
      <ErrorScreen
        type="location_denied"
        onRetry={onRetry}
        onCancel={() => {}}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {t('confirm_location')}
        </h2>
        <p className="text-gray-600 text-sm">
          {t('location_instruction')}
        </p>
      </div>

      <LocationCapture
        onLocationCapture={handleLocationChange}
      />
    </div>
  );
}

function DetailsStep({ category, setCategory, description, setDescription }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {t('complaint_details')}
        </h2>
        <p className="text-gray-600 text-sm">
          {t('details_instruction')}
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          {t('select_category')} <span className="text-red-500">*</span>
        </label>
        <CategorySelector
          selected={category}
          onSelect={setCategory}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('description_optional')}
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={500}
          placeholder={t('description_placeholder')}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
        />
        <p className="text-xs text-gray-400 mt-1 text-right">
          {description.length}/500
        </p>
      </div>
    </div>
  );
}

function ReviewStep({ data, onEdit }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {t('review_complaint')}
        </h2>
        <p className="text-gray-600 text-sm">
          {t('review_instruction')}
        </p>
      </div>

      <ComplaintPreview
        image={data.image}
        location={data.location}
        category={data.category}
        description={data.description}
        timestamp={data.timestamp}
        onEditImage={() => onEdit(0)}
        onEditLocation={() => onEdit(1)}
        onEditCategory={() => onEdit(2)}
        onEditDescription={() => onEdit(2)}
      />
    </div>
  );
}

// Main component with connectivity wrapper
function SubmitComplaintContent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const { addToast } = useToastStore();
  const { language } = useSettingsStore();
  const { isOnline } = useConnectivity();
  const autoSaveTimer = useRef(null);

  // State
  const [showConsent, setShowConsent] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState(0);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicates, setDuplicates] = useState([]);
  const [submittedComplaintId, setSubmittedComplaintId] = useState(null);
  const [errors, setErrors] = useState({});
  const [confirmNotDuplicate, setConfirmNotDuplicate] = useState(false);

  // Form data
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');

  // Steps configuration
  const steps = [
    { id: 'capture', label: t('step_capture'), description: t('take_photo') },
    { id: 'location', label: t('step_location'), description: t('detect_gps') },
    { id: 'details', label: t('step_details'), description: t('add_info') },
    { id: 'review', label: t('step_review'), description: t('confirm') },
  ];

  // Load draft on mount
  useEffect(() => {
    const loadDraft = async () => {
      const draft = await getDraftComplaint();
      if (draft && draft.savedAt) {
        const savedDate = new Date(draft.savedAt);
        const hoursSinceSave = (Date.now() - savedDate.getTime()) / (1000 * 60 * 60);
        
        // Only load drafts less than 24 hours old
        if (hoursSinceSave < 24) {
          if (draft.image) setImage(draft.image);
          if (draft.location) setLocation(draft.location);
          if (draft.category) setCategory(draft.category);
          if (draft.description) setDescription(draft.description);
          addToast(t('draft_restored'), 'info');
        }
      }
    };
    loadDraft();
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }

    autoSaveTimer.current = setTimeout(async () => {
      if (image || location || category || description) {
        await saveDraftComplaint({
          image,
          location,
          category,
          description,
          timestamp: new Date().toISOString(),
        });
      }
    }, 2000);

    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, [image, location, category, description]);

  // Validate step
  const canProceed = useCallback(() => {
    switch (currentStep) {
      case 0: return !!image;
      case 1: return !!(location?.latitude && location?.longitude);
      case 2: return !!category;
      case 3: return true;
      default: return false;
    }
  }, [currentStep, image, location, category]);

  // Navigation
  const goNext = async () => {
    if (!canProceed()) return;

    if (currentStep === 2) {
      // Check for duplicates before proceeding to review
      await checkDuplicates();
    } else if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const goBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const goToStep = (step) => {
    if (step < currentStep) {
      setCurrentStep(step);
    }
  };

  // Check duplicates
  const checkDuplicates = async () => {
    if (!location?.latitude || !location?.longitude || !category) return;

    try {
      const result = await complaintApi.checkDuplicates(
        location.latitude,
        location.longitude,
        category
      );

      if (result.success && result.data.hasDuplicates) {
        setDuplicates(result.data.duplicates);
        setShowDuplicateModal(true);
      } else {
        setCurrentStep(3);
      }
    } catch (error) {
      console.error('Duplicate check failed:', error);
      setCurrentStep(3);
    }
  };

  // Submit complaint
  const handleSubmit = async (skipDuplicateCheck = false) => {
    if (!canProceed() || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitProgress(10);

    try {
      // Compress image
      setSubmitProgress(30);
      const compressedImage = await compressDataUrl(image, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1920,
      });

      setSubmitProgress(50);

      // Create form data
      const formData = new FormData();
      
      // Convert base64 to blob
      const response = await fetch(compressedImage.dataUrl);
      const blob = await response.blob();
      formData.append('image', blob, 'complaint-image.jpg');
      
      formData.append('category', category);
      formData.append('description', description || '');
      formData.append('latitude', location.latitude.toString());
      formData.append('longitude', location.longitude.toString());
      formData.append('address', location.address || '');
      formData.append('preferredLanguage', language);
      
      // If user confirmed not a duplicate, pass this flag
      if (skipDuplicateCheck || confirmNotDuplicate) {
        formData.append('confirmNotDuplicate', 'true');
      }
      
      if (sessionId) {
        formData.append('sessionId', sessionId);
      }

      setSubmitProgress(70);

      // Submit
      const result = await complaintApi.create(formData);

      setSubmitProgress(90);

      if (result.success) {
        // Clear draft
        await clearDraftComplaint();
        
        setSubmittedComplaintId(result.data.complaintId);
        setSubmitProgress(100);
        addToast(t('complaint_submitted_toast'), 'success');
      } else if (result.isDuplicate) {
        // Show duplicate warning modal
        setDuplicates(result.duplicates || []);
        setShowDuplicateModal(true);
        setSubmitProgress(0);
      } else {
        throw new Error(result.message || 'Submission failed');
      }
    } catch (error) {
      console.error('Submit error:', error);
      
      if (!isOnline) {
        // Queue for offline submission
        addToast(t('saved_for_later'), 'warning');
      } else {
        addToast(error.message || t('submission_failed'), 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle consent
  const handleConsentAccept = () => {
    setShowConsent(false);
  };

  const handleConsentDecline = () => {
    navigate('/');
  };

  // Show success screen
  if (submittedComplaintId) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8">
        <ComplaintSuccess
          complaintId={submittedComplaintId}
          trackingUrl={`${window.location.origin}/track/${submittedComplaintId}`}
          estimatedTime={t('estimated_3_5_days')}
          onTrackStatus={() => navigate(`/track/${submittedComplaintId}`)}
          onNewComplaint={() => {
            setSubmittedComplaintId(null);
            setImage(null);
            setLocation(null);
            setCategory('');
            setDescription('');
            setCurrentStep(0);
          }}
        />
      </div>
    );
  }

  // Show consent screen
  if (showConsent) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8">
        <ConsentBanner
          onAccept={handleConsentAccept}
          onDecline={handleConsentDecline}
          requiredPermissions={['camera', 'location', 'data']}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Offline Banner */}
      <OfflineBanner />

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentStep > 0 ? (
                <button
                  onClick={goBack}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
                </button>
              ) : (
                <Link to="/" className="p-2 hover:bg-gray-100 rounded-lg transition">
                  <XMarkIcon className="w-5 h-5 text-gray-600" />
                </Link>
              )}
              <h1 className="font-semibold text-gray-900">{t('new_complaint')}</h1>
            </div>

            <div className="flex items-center gap-3">
              <StatusIndicators showGPS={currentStep === 1} />
              <LanguageSelector compact />
            </div>
          </div>
        </div>
      </header>

      {/* Stepper */}
      <div className="bg-white border-b border-gray-100 px-4 py-2">
        <div className="max-w-lg mx-auto">
          <Stepper
            steps={steps}
            currentStep={currentStep}
            onStepClick={goToStep}
          />
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 px-4 py-6">
        <div className="max-w-lg mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {currentStep === 0 && (
                <CaptureStep
                  image={image}
                  onCapture={setImage}
                  onRetake={() => setImage(null)}
                  error={errors.camera}
                  onRetry={() => setErrors(e => ({ ...e, camera: null }))}
                />
              )}
              {currentStep === 1 && (
                <LocationStep
                  location={location}
                  onLocationUpdate={setLocation}
                  error={errors.location}
                  onRetry={() => setErrors(e => ({ ...e, location: null }))}
                />
              )}
              {currentStep === 2 && (
                <DetailsStep
                  category={category}
                  setCategory={setCategory}
                  description={description}
                  setDescription={setDescription}
                />
              )}
              {currentStep === 3 && (
                <ReviewStep
                  data={{ image, location, category, description, timestamp: new Date().toISOString() }}
                  onEdit={goToStep}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer Actions */}
      <footer className="bg-white border-t border-gray-200 px-4 py-4 safe-area-bottom">
        <div className="max-w-lg mx-auto">
          {currentStep === 3 ? (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !isOnline}
              className={`w-full py-4 rounded-xl font-medium text-white flex items-center justify-center gap-2 transition ${
                isSubmitting
                  ? 'bg-primary-400 cursor-wait'
                  : 'bg-primary-600 hover:bg-primary-700'
              }`}
            >
              {isSubmitting ? (
                <>
                  <CloudArrowUpIcon className="w-5 h-5 animate-pulse" />
                  {t('submitting')} ({submitProgress}%)
                </>
              ) : (
                <>
                  <CheckIcon className="w-5 h-5" />
                  {t('submit_complaint')}
                </>
              )}
            </button>
          ) : (
            <button
              onClick={goNext}
              disabled={!canProceed()}
              className={`w-full py-4 rounded-xl font-medium flex items-center justify-center gap-2 transition ${
                canProceed()
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {t('continue')}
              <ArrowRightIcon className="w-5 h-5" />
            </button>
          )}

          {/* Offline warning */}
          {!isOnline && (
            <p className="text-center text-sm text-amber-600 mt-3 flex items-center justify-center gap-1">
              <ExclamationTriangleIcon className="w-4 h-4" />
              {t('offline_submit_warning')}
            </p>
          )}
        </div>
      </footer>

      {/* Duplicate Warning Modal */}
      <DuplicateWarningModal
        isOpen={showDuplicateModal}
        onClose={() => setShowDuplicateModal(false)}
        duplicates={duplicates}
        onProceed={() => {
          setShowDuplicateModal(false);
          setConfirmNotDuplicate(true);
          // Resubmit with duplicate confirmation
          handleSubmit(true);
        }}
      />
    </div>
  );
}

// Export wrapped with connectivity provider
export default function EnhancedSubmitComplaintPage() {
  return (
    <ConnectivityProvider>
      <SubmitComplaintContent />
    </ConnectivityProvider>
  );
}
