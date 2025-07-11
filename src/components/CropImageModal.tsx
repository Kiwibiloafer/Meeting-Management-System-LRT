import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';

interface CropImageModalProps {
  open: boolean;
  image: string | null;
  onClose: () => void;
  onCropComplete: (croppedBlob: Blob, croppedUrl: string) => void;
}

function getCroppedImg(imageSrc: string, crop: any): Promise<{ blob: Blob, url: string }> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.src = imageSrc;
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = crop.width;
      canvas.height = crop.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('No ctx');
      ctx.drawImage(
        image,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height
      );
      canvas.toBlob((blob) => {
        if (!blob) return reject('No blob');
        const url = URL.createObjectURL(blob);
        resolve({ blob, url });
      }, 'image/jpeg');
    };
    image.onerror = reject;
  });
}

const CropImageModal: React.FC<CropImageModalProps> = ({ open, image, onClose, onCropComplete }) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [processing, setProcessing] = useState(false);

  const onCropChange = (c: any) => setCrop(c);
  const onZoomChange = (z: number) => setZoom(z);
  const onCropCompleteHandler = useCallback((_: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCrop = async () => {
    if (!image || !croppedAreaPixels) return;
    setProcessing(true);
    try {
      const { blob, url } = await getCroppedImg(image, croppedAreaPixels);
      onCropComplete(blob, url);
      onClose();
    } catch (e) {
      alert('Failed to crop image');
    } finally {
      setProcessing(false);
    }
  };

  if (!open || !image) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg p-4 w-[350px] max-w-full">
        <div className="relative w-[300px] h-[300px] bg-black">
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={onCropChange}
            onZoomChange={onZoomChange}
            onCropComplete={onCropCompleteHandler}
          />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-3 py-1 rounded bg-gray-200">Batal</button>
          <button onClick={handleCrop} className="px-3 py-1 rounded bg-blue-600 text-white" disabled={processing}>
            {processing ? 'Memproses...' : 'Simpan'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CropImageModal; 