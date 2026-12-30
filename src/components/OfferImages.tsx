import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Utensils } from 'lucide-react';
import { frontendApiClient } from '../services/apiClient';
import type { Offer } from '../types';
import './OfferImages.css';

function OfferPhoto({ url, alt, onError }: { url: string | null; alt: string; onError: () => void }) {
  const [ready, setReady] = useState(false);
  return (
    <div aria-busy={!ready} className="relative min-w-0 flex-1 basis-48 aspect-[2/1] max-h-72 rounded-xl overflow-hidden bg-[#F2EDE4]">
      {!ready && <div className="absolute inset-0 bg-[#E5DCCE] motion-safe:animate-pulse" />}
      {url && <img src={url} alt={alt} onLoad={() => setReady(true)} onError={onError}
        className={`absolute inset-0 size-full object-cover motion-safe:transition-opacity motion-safe:duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`} />}
    </div>
  );
}

export function OfferImages({ offer, thumbnail, animate }: { offer: Pick<Offer, 'offer_id' | 'product_name' | 'image_path' | 'image_url' | 'image_urls'>; thumbnail?: boolean; animate?: boolean }) {
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);
  const [cover, setCover] = useState<{ path: string; url: string } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const path = offer.image_path;
    if (!path) return;
    let cancelled = false;
    setUnavailable(false);
    frontendApiClient.getOfferImage(offer.offer_id).then(({ data }) => {
      if (!cancelled) setCover({ path, url: data.image_url });
    }).catch(() => { if (!cancelled) setUnavailable(true); });
    return () => { cancelled = true; };
  }, [offer.offer_id, offer.image_path]);
  const signed = cover && cover.path === offer.image_path ? cover.url : null;
  const urls = new Set([signed, offer.image_url, ...(offer.image_urls ?? [])]);
  const images = [...urls].filter((url): url is string =>
    typeof url === 'string' && !!url.trim() && !failed.includes(url)
  );
  if (thumbnail) {
    const url = images[0];
    const pending = url ? loaded !== url : offer.image_path && !unavailable && !signed;
    return (
      <div className={`size-14 rounded-lg overflow-hidden bg-[#EFE8DE] grid place-items-center text-[#9C4A28] ${pending ? 'motion-safe:animate-pulse' : ''}`}>
        {url ? <img key={url} src={url} alt="" className="size-full object-cover"
          onLoad={() => setLoaded(url)} onError={() => setFailed(prev => [...prev, url])} />
          : !pending && <Utensils size={20} aria-hidden />}
      </div>
    );
  }
  const waitingForCover = offer.image_path && !signed && !unavailable;
  if (animate && (images.length || waitingForCover)) {
    const photos = waitingForCover ? [null, ...images] : images;
    return (
      <div className="offer-photo-reveal">
        <div className="flex flex-wrap gap-2 min-h-0 overflow-hidden">
          {photos.map((url, i) => (
            <OfferPhoto key={url ?? 'pending'} url={url} alt={`${offer.product_name} · Foto ${i + 1}`}
              onError={() => url && setFailed(prev => [...prev, url])} />
          ))}
        </div>
      </div>
    );
  }
  if (!images.length) return offer.image_path && (unavailable || (signed && failed.includes(signed)))
    ? <p className="text-xs text-[#7A7269]">Portada no disponible.</p> : null;

  return (
    <div className="flex flex-wrap gap-2">
      {images.map((url, i) => (
        <img key={url} src={url} alt={`${offer.product_name} · Foto ${i + 1}`}
          className="min-w-0 flex-1 basis-48 aspect-[2/1] max-h-72 rounded-xl object-cover"
          onError={() => setFailed(prev => [...prev, url])} />
      ))}
    </div>
  );
}

async function isJpeg(file: File) {
  if (!/\.jpe?g$/i.test(file.name) || (file.type && file.type !== 'image/jpeg')) return false;
  try {
    const bytes = new Uint8Array(await file.slice(0, 3).arrayBuffer());
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return false;
    const bitmap = await createImageBitmap(file);
    const valid = bitmap.width * bitmap.height <= 24_000_000;
    bitmap.close();
    return valid;
  } catch {
    return false;
  }
}

function Preview({ file, remove }: { file: File; remove: () => void }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);

  return (
    <div className="relative">
      <img src={url} alt={file.name} className="h-12 w-16 rounded-lg object-cover" />
      <button type="button" onClick={remove} aria-label={`Quitar ${file.name}`}
        className="absolute top-1 right-1 rounded-full p-1 bg-white text-[#524B43] hover:text-red-700 cursor-pointer shadow">
        <X size={15} />
      </button>
    </div>
  );
}

export function OfferImagePicker({ file, onChange, checking, onChecking, disabled, error, setError }: {
  file: File | null;
  onChange: (file: File | null) => void;
  checking: boolean;
  onChecking: (checking: boolean) => void;
  disabled: boolean;
  error: string;
  setError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  async function select(incoming: File[]) {
    if (disabled || checking || !incoming.length) return;
    setError('');
    if (incoming.length !== 1) return setError('Selecciona una sola portada.');
    const next = incoming[0];
    if (next.size > 4 * 1024 * 1024) return setError('La imagen supera los 4 MB.');
    onChecking(true);
    if (await isJpeg(next)) onChange(next);
    else setError('Usa un archivo .jpg o .jpeg válido de hasta 24 megapíxeles.');
    onChecking(false);
  }

  return (
    <fieldset className="space-y-2 min-w-0" disabled={disabled}>
      <legend className="text-xs font-medium text-[#524B43]">Portada de la oferta (opcional)</legend>
      <input hidden type="file" accept=".jpg,.jpeg" ref={input}
        onChange={e => {
          select(Array.from(e.currentTarget.files ?? []));
          e.currentTarget.value = '';
        }} />
      <button type="button" data-dragging={dragging} aria-busy={checking}
        className="offer-drop relative flex flex-col items-center justify-center gap-1 w-full rounded-xl bg-white py-2 text-[#9C4A28] hover:bg-[#FAF4ED] cursor-pointer focus-visible:outline-2"
        onClick={() => !checking && input.current?.click()}
        onDragOver={e => {
          e.preventDefault();
          if (e.dataTransfer.types.includes('Files')) {
            e.dataTransfer.dropEffect = 'copy';
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          select(Array.from(e.dataTransfer.files));
        }}>
        <svg aria-hidden="true" className="absolute inset-0 w-full h-full p-px" fill="none">
          <rect width="100%" height="100%" rx="11" stroke="currentColor" strokeWidth="2" strokeDasharray="8 6" />
        </svg>
        <ImagePlus size={22} className="offer-drop-icon mb-1" />
        <span className="text-xs font-semibold">
          {checking ? 'Verificando imagen…' : dragging ? 'Suelta aquí la imagen' : file ? 'Cambiar portada' : 'Arrastra una imagen o haz clic para elegirla'}
        </span>
        <span className="text-xs text-[#74685F]">JPG o JPEG · Hasta 4 MB</span>
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}{' '}
          <button type="button" onClick={() => setError('')} className="underline cursor-pointer">
            {file ? 'Conservar portada anterior' : 'Continuar sin portada'}
          </button>
        </p>
      )}
      {file && (
        <div className="flex items-center gap-3 text-xs text-[#67594E]">
          <Preview file={file} remove={() => { onChange(null); setError(''); }} />
          <span className="min-w-0 truncate">{file.name}</span>
        </div>
      )}
    </fieldset>
  );
}
