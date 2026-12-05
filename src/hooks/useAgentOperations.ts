import { useEffect, useRef, useState } from 'react';
import { AgentApiError, agentApi } from '../services/agentApi';
import type { AgentEarnings, AgentQueueSelf } from '../types/agent';

type Language = 'en' | 'sw';

/** Pure request construction keeps the exact existing API payload visible and testable. */
export function buildRejectionPayload(reason: string, customText: string) {
  return { reason: reason === 'Other' ? `Other: ${customText}` : reason };
}

export function useAgentOperations({ token, refreshCategories, categories = [] }: {
  token: string | null;
  refreshCategories?: () => void;
  categories?: any[];
}) {
  const queueRequestSequenceRef = useRef(0);
  const activeTokenRef = useRef(token);
  activeTokenRef.current = token;
  const [agentStatus, setAgentStatus] = useState<string>('pending');
  const [queueError, setQueueError] = useState('');
  const [queueErrorCode, setQueueErrorCode] = useState<string | null>(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [expectedDropoffs, setExpectedDropoffs] = useState<any[]>([]);
  const [holdingPickups, setHoldingPickups] = useState<any[]>([]);
  const [agentProfile, setAgentProfile] = useState<AgentQueueSelf | null>(null);
  // Issue B — the Agent Hub's earnings projection carries BOTH states: completed
  // (paid) earnings and settlement-window pending earnings. The server computes
  // both from authoritative ledger rows; the browser never derives money.
  const [agentEarnings, setAgentEarnings] = useState<AgentEarnings | null>(null);
  const [dropoffCodeInput, setDropoffCodeInput] = useState('');
  const [operationError, setOperationError] = useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionProcessing, setActionProcessing] = useState(false);
  const [processingItemId, setProcessingItemId] = useState<string | null>(null);

  const [verifyingItemId, setVerifyingItemId] = useState<string | null>(null);
  const [verifyCategoryId, setVerifyCategoryId] = useState('');
  const [verifyName, setVerifyName] = useState('');
  const [verifyDocNumber, setVerifyDocNumber] = useState('');
  const [verifyDescription, setVerifyDescription] = useState('');
  const [verifyFoundArea, setVerifyFoundArea] = useState('');
  const [verifyPhysicallyChecked, setVerifyPhysicallyChecked] = useState(false);
  const [verifyReason, setVerifyReason] = useState('Finder entered wrong information');
  const [verifyReasonDetail, setVerifyReasonDetail] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [categoryProposalName, setCategoryProposalName] = useState('');
  const [categoryProposalBusy, setCategoryProposalBusy] = useState(false);
  const [categoryProposalMessage, setCategoryProposalMessage] = useState('');

  const [rejectingItemId, setRejectingItemId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Not a real item');
  const [rejectionCustomText, setRejectionCustomText] = useState('');

  const [claimVerification, setClaimVerification] = useState({
    claimantIdentityChecked: false,
    privateDetailsMatched: false,
    physicalItemMatched: false,
    documentOrSerialChecked: false,
    categorySpecificEvidenceChecked: false,
  });
  const claimVerificationRef = useRef(claimVerification);
  claimVerificationRef.current = claimVerification;

  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    verificationRequired?: boolean;
    onConfirm: () => Promise<boolean>;
  } | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [pickupCodeModal, setPickupCodeModal] = useState<{
    claimId: string;
    code: string;
    photoBase64: string | null;
  } | null>(null);
  const [useHandoverCamera, setUseHandoverCamera] = useState(false);
  const handoverPhotoInputRef = useRef<HTMLInputElement>(null);
  const handoverVideoRef = useRef<HTMLVideoElement | null>(null);
  const handoverCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const anyModalOpen = Boolean(confirmModal || pickupCodeModal);

  const finishProcessing = () => { setActionProcessing(false); setProcessingItemId(null); };

  const fetchQueues = async () => {
    if (!token) return;
    const requestId = ++queueRequestSequenceRef.current;
    setQueueLoading(true);
    try {
      const data = await agentApi.getQueue(token);
      // A previous agent's response must never overwrite the current account's
      // queue, even when the network resolves requests out of order.
      if (requestId !== queueRequestSequenceRef.current || activeTokenRef.current !== token) return;
      setQueueError(''); setQueueErrorCode(null); setAgentStatus('active'); setAgentProfile(data.agent);
      setAgentEarnings(data.earnings || null); setExpectedDropoffs(data.pendingDropoffs); setHoldingPickups(data.holdingItems);
    } catch (e) {
      if (requestId !== queueRequestSequenceRef.current || activeTokenRef.current !== token) return;
      console.error(e);
      const serverMessage = e instanceof AgentApiError ? e.message.trim() : '';
      const serverCode = e instanceof AgentApiError ? (e.code ?? null) : null;
      setQueueErrorCode(serverCode);
      setQueueError(serverMessage || ("We couldn't load your agent hub right now. Check your connection and try again."));
    } finally {
      if (requestId === queueRequestSequenceRef.current && activeTokenRef.current === token) {
        setQueueLoading(false);
      }
    }
  };
  const retryQueue = () => { setQueueError(''); setQueueErrorCode(null); void fetchQueues(); };
  useEffect(() => {
    // A token change starts a new identity boundary. Clear the previous agent's
    // operational and financial read model before loading the new identity.
    queueRequestSequenceRef.current += 1;
    setQueueLoading(false);
    setQueueError('');
    setQueueErrorCode(null);
    setAgentStatus('pending');
    setExpectedDropoffs([]);
    setHoldingPickups([]);
    setAgentProfile(null);
    setAgentEarnings(null);
    if (token) void fetchQueues();
  }, [token]);

  // Payout status can change after an agent has opened the Hub (for example,
  // when IntaSend later confirms a transfer). Refresh the authoritative queue
  // and earnings projection when the agent returns to this tab; the explicit
  // Refresh earnings control remains available for an immediate check.
  useEffect(() => {
    if (!token) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void fetchQueues();
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [token]);

  const openVerificationPanel = (item: any) => {
    refreshCategories?.(); setVerifyingItemId(item.id); setVerifyCategoryId(item.verified_category_id || item.finder_selected_category_id || item.suggested_category_id || item.category_id || '');
    // Finder-entered holder names and raw document numbers remain in the
    // Finder's browser session; the Agent starts with blank fields and verifies
    // identity directly from the physical document.
    setVerifyName(''); setVerifyDocNumber('');
    setVerifyDescription(item.description || ''); setVerifyFoundArea(item.location_description || '');
    setVerifyPhysicallyChecked(false); setVerifyReason(!item.category_id && !item.finder_selected_category_id ? 'Finder information incomplete' : 'Finder entered wrong information');
    setVerifyReasonDetail(''); setVerifyError(''); setActionSuccessMsg('');
  };
  const submitAgentCategoryProposal = async (item: any) => {
    const proposedName = categoryProposalName.trim();
    if (!item?.id || !proposedName) {
      setCategoryProposalMessage('Enter the missing category name first.');
      return;
    }
    setCategoryProposalBusy(true);
    setCategoryProposalMessage('');
    try {
      const result = await agentApi.proposeCategory(token!, {
        dropoffCode: item.id,
        proposedName,
        description: item.description || '',
      });
      setCategoryProposalName('');
      setCategoryProposalMessage(result.message || 'Category proposal submitted for Admin/Owner review.');
      void fetchQueues();
    } catch (error: any) {
      setCategoryProposalMessage(error?.message || 'Could not submit the category proposal.');
    } finally {
      setCategoryProposalBusy(false);
    }
  };

  const hasCorrections = (item: any) => {
    if (!item) return false;
    // A photo suggestion is not a Finder-reported category. If the Finder
    // supplied no category, the Agent's physical choice is a correction from
    // an unclassified report, even when it agrees with the photo suggestion.
    const reportedCategoryId = item.finder_selected_category_id || item.category_id || '';
    return verifyCategoryId !== reportedCategoryId ||
      Boolean(verifyName.trim()) ||
      Boolean(verifyDocNumber.trim()) ||
      verifyDescription !== (item.description || '') ||
      verifyFoundArea !== (item.location_description || '');
  };

  const handleSubmitVerification = async (item: any, outcome: 'confirmed' | 'corrected') => {
    setVerifyError(''); setActionSuccessMsg(''); setActionProcessing(true); setProcessingItemId(item?.id ?? null);
    const changed = hasCorrections(item);
    if (outcome === 'corrected' && !changed) { setVerifyError('No fields were actually changed — use "Confirm As Reported" instead, or edit a field first.'); finishProcessing(); return; }
    try {
      const selectedCategory = categories.find((category: any) => category.id === verifyCategoryId);
      const selectedCategoryIsSensitive = selectedCategory ? selectedCategory.is_sensitive_document !== false : true;
      await agentApi.verifyItem(token!, {
        dropoffCode: item.id,
        categoryId: verifyCategoryId,
        name: selectedCategoryIsSensitive ? (verifyName.trim() || null) : null,
        documentNumber: selectedCategoryIsSensitive ? (verifyDocNumber.trim() || null) : null,
        description: verifyDescription.trim() || null,
        foundArea: verifyFoundArea.trim(),
        reason: changed ? verifyReason : '',
        reasonDetail: changed ? (verifyReasonDetail || null) : null,
        physicallyVerified: verifyPhysicallyChecked,
      });
      const approveData = await agentApi.confirmDropoff(token!, { dropoffCode: item.id });
      setActionSuccessMsg(approveData.message); setVerifyingItemId(null); void fetchQueues();
    } catch (e: any) { setVerifyError(e.message); } finally { finishProcessing(); }
  };

  const handleLookupDropoff = (event: React.FormEvent) => {
    event.preventDefault(); setOperationError('');
    const item = expectedDropoffs.find(i => i.id.trim().toUpperCase() === dropoffCodeInput.trim().toUpperCase());
    if (!item) { setOperationError('No pending item found with that drop-off code.'); return; }
    openVerificationPanel(item); setDropoffCodeInput('');
  };
  const handleRejectDropoff = async (dropoffCode: string) => {
    setActionSuccessMsg(''); setOperationError(''); setActionProcessing(true); setProcessingItemId(dropoffCode);
    try { const data = await agentApi.rejectDropoff(token!, { dropoffCode, ...buildRejectionPayload(rejectionReason, rejectionCustomText) }); setActionSuccessMsg(data.message); setRejectingItemId(null); void fetchQueues(); }
    catch (e: any) { setOperationError(e.message); } finally { finishProcessing(); }
  };

  const handleConfirmHandover = (claimId: string) => { setActionSuccessMsg(''); setOperationError(''); setPickupCodeModal({ claimId, code: '', photoBase64: null }); };
  const handleHandoverPhotoCapture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !pickupCodeModal) return;

    // Match the backend storage contract before reading a potentially large
    // file into memory. The server still performs authoritative magic-byte and
    // decoded-size validation; this is an early, user-friendly guard only.
    const supportedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!supportedTypes.includes(file.type.toLowerCase())) {
      setOperationError('Unsupported photo format. Choose a JPEG, PNG, GIF or WEBP image.');
      event.target.value = '';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setOperationError('Handover photo is too large. Choose an image no larger than 8MB.');
      event.target.value = '';
      return;
    }

    setOperationError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setOperationError('The selected photo could not be read. Please choose it again.');
        return;
      }
      setPickupCodeModal((current) => current ? { ...current, photoBase64: reader.result as string } : current);
    };
    reader.onerror = () => setOperationError('The selected photo could not be read. Please choose it again.');
    reader.readAsDataURL(file);
    // Allow choosing the same file again after replacing/removing it.
    event.target.value = '';
  };
  const stopHandoverCamera = () => {
    const video = handoverVideoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (video) video.srcObject = null;
    setUseHandoverCamera(false);
  };

  // A modal can be dismissed by navigation or its parent unmounting, not only
  // by the visible Cancel button. Never leave a camera track running after the
  // Agent workspace has gone away.
  useEffect(() => () => {
    const video = handoverVideoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (video) video.srcObject = null;
  }, []);

  const startHandoverCamera = async () => {
    setOperationError('');
    setUseHandoverCamera(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is unavailable.');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!handoverVideoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error('Camera preview is unavailable.');
      }
      handoverVideoRef.current.srcObject = stream;
      await handoverVideoRef.current.play();
    } catch (e) {
      console.error('Camera access denied:', e);
      setOperationError('Could not access camera. Please use file upload instead.');
      setUseHandoverCamera(false);
    }
  };

  const captureHandoverFrame = () => {
    if (!handoverVideoRef.current || !handoverCanvasRef.current || !pickupCodeModal) return;
    const video = handoverVideoRef.current, canvas = handoverCanvasRef.current;
    if (!video.videoWidth || !video.videoHeight) {
      setOperationError('The camera is still starting. Please wait a moment and try again.');
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPickupCodeModal({ ...pickupCodeModal, photoBase64: canvas.toDataURL('image/jpeg') });
    stopHandoverCamera();
  };
  const submitConfirmHandover = async () => {
    if (!pickupCodeModal) return;
    const { claimId, code, photoBase64 } = pickupCodeModal;
    if (!code || code.trim() === '') { setOperationError('Ask the owner for their secret pickup code first.'); return; }
    setOperationError(''); setActionProcessing(true); setProcessingItemId(claimId);
    try { const data = await agentApi.confirmHandover(token!, { claimId, pickupCode: code.trim(), handoverPhotoBase64: photoBase64 }); setActionSuccessMsg(data.message); stopHandoverCamera(); setPickupCodeModal(null); void fetchQueues(); }
    catch (e: any) { setOperationError(e.message); } finally { finishProcessing(); }
  };
  const handleConfirmViewing = (claimId: string) => {
    setActionSuccessMsg(''); setOperationError('');
    setClaimVerification({
      claimantIdentityChecked: false,
      privateDetailsMatched: false,
      physicalItemMatched: false,
      documentOrSerialChecked: false,
      categorySpecificEvidenceChecked: false,
    });
    setConfirmModal({
      title: 'Record Ownership Verification',
      message: "Complete the checks below only after meeting the claimant and comparing their answers with the item. Do not record full document numbers or other unnecessary personal data. Once you confirm the claimant's ownership verification, the claim's 24-hour payment window begins.",
      verificationRequired: true,
      onConfirm: async () => {
        const verification = claimVerificationRef.current;
        if (!Object.values(verification).every(Boolean)) {
          setOperationError('Complete all four verification checks before confirming.');
          return false;
        }
        setActionProcessing(true); setProcessingItemId(claimId);
        try {
          const data = await agentApi.confirmViewing(token!, claimId, verification);
          setActionSuccessMsg(data.message); void fetchQueues(); return true;
        } catch (e: any) {
          setOperationError(e.message); return false;
        } finally { finishProcessing(); }
      },
    });
  };

  useEffect(() => {
    if (!anyModalOpen) return;

    previouslyFocusedRef.current = (typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null);

    dialogRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (modalBusy) return;
        setConfirmModal(null);
        setPickupCodeModal(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [anyModalOpen, modalBusy]);

  return { agentStatus, queueErrorCode, queueError, queueLoading, expectedDropoffs, holdingPickups, agentProfile, agentEarnings, dropoffCodeInput, setDropoffCodeInput, operationError, setOperationError, actionSuccessMsg, setActionSuccessMsg, actionProcessing, processingItemId, verifyingItemId, setVerifyingItemId, verifyCategoryId, setVerifyCategoryId, verifyName, setVerifyName, verifyDocNumber, setVerifyDocNumber, verifyDescription, setVerifyDescription, verifyFoundArea, setVerifyFoundArea, verifyPhysicallyChecked, setVerifyPhysicallyChecked, verifyReason, setVerifyReason, verifyReasonDetail, setVerifyReasonDetail, verifyError, categoryProposalName, setCategoryProposalName, categoryProposalBusy, categoryProposalMessage, submitAgentCategoryProposal, rejectingItemId, setRejectingItemId, rejectionReason, setRejectionReason, rejectionCustomText, setRejectionCustomText, claimVerification, setClaimVerification, confirmModal, setConfirmModal, modalBusy, setModalBusy, pickupCodeModal, setPickupCodeModal, useHandoverCamera, handoverPhotoInputRef, handoverVideoRef, handoverCanvasRef, dialogRef, retryQueue, openVerificationPanel, hasCorrections, handleSubmitVerification, handleLookupDropoff, handleRejectDropoff, handleConfirmHandover, handleHandoverPhotoCapture, startHandoverCamera, stopHandoverCamera, captureHandoverFrame, submitConfirmHandover, handleConfirmViewing };
}
