import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import Modal from './Modal'

interface PhotoOptions {
  src: string
  title?: ReactNode
  subtitle?: ReactNode
}

type OpenPhoto = (options: PhotoOptions) => void

const PhotoViewerContext = createContext<OpenPhoto | null>(null)

/** `openPhoto({ src, title })` — rasmni katta ko'rinishda ochadi (xodim rasmi, terminal surati). */
export function PhotoViewerProvider({ children }: { children: ReactNode }) {
  const [photo, setPhoto] = useState<PhotoOptions | null>(null)
  const open = useCallback<OpenPhoto>((options) => setPhoto(options), [])

  return (
    <PhotoViewerContext.Provider value={open}>
      {children}
      <Modal show={photo !== null} onHide={() => setPhoto(null)} size="md">
        <Modal.Header closeButton>
          {photo?.title && <Modal.Title>{photo.title}</Modal.Title>}
          {photo?.subtitle && <p className="mt-0.5 text-xs text-subtle">{photo.subtitle}</p>}
        </Modal.Header>
        <Modal.Body className="flex justify-center">
          {photo && (
            <img
              src={photo.src}
              alt=""
              className="max-h-[70vh] w-auto max-w-full rounded-xl border border-line bg-surface-2 object-contain"
            />
          )}
        </Modal.Body>
      </Modal>
    </PhotoViewerContext.Provider>
  )
}

export function usePhotoViewer(): OpenPhoto {
  const ctx = useContext(PhotoViewerContext)
  if (!ctx) throw new Error('PhotoViewerProvider topilmadi')
  return ctx
}
