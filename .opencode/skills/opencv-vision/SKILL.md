---
name: OpenCV Vision
description: Visión artificial de VIGIA: captura de vídeo con OpenCV, detección con YOLO (Ultralytics), seguimiento con ByteTrack y geometría de zonas restringidas. Usar al trabajar en detección, seguimiento o procesamiento de fotogramas.
---

# OpenCV Vision — VIGIA

## Cuándo usarla

- Módulos `backend/app/detection/`, `backend/app/tracking/` y cualquier procesamiento de fotogramas.
- Decisiones sobre modelo, dispositivo o punto de referencia de las zonas.

## Procedimiento

1. **Captura (OpenCV):** abre MP4 primero; webcam y RTSP en fases posteriores. Maneja fallos de lectura y desconexiones (caso P-07): la fuente perdida se registra como evento, no tumba el proceso.
2. **Perfil de dispositivo:** `VISION_DEVICE` (`cpu` en casa, `0` en el centro). No asumir GPU disponible.
3. **Detección (YOLO/Ultralytics):** modelo ligero de la familia YOLO, clase `person`. Verificar la licencia AGPL-3.0 antes de distribuir el proyecto (spec §15.1).
4. **Seguimiento (ByteTrack):** asociar detecciones entre fotogramas. El ID temporal **no es una identidad** (spec §1.1): si se pierde la trayectoria, el ID cambia.
5. **Geometría de zonas:** punto de referencia = centro inferior de la caja (aproximación a los pies); comprobar pertenencia al polígono y detectar la transición fuera→dentro para no repetir alertas en cada fotograma.
6. **Métricas:** registra FPS, latencia por fase y falsos positivos (spec §13.2). No anuncies precisiones sin conjunto de pruebas documentado.

## Criterios de calidad

- [ ] Vídeo de prueba procesado con cajas e IDs visibles (fase 1 del plan de desarrollo).
- [ ] Una entrada en zona restringida genera exactamente un evento (P-03).
- [ ] Fuente interrumpida registrada sin excepción no controlada (P-07).
- [ ] Dispositivo controlado por entorno; sin valores duros de modelo ni ruta.

## Recursos

- OpenCV: <https://docs.opencv.org/>
- Ultralytics seguimiento: <https://docs.ultralytics.com/es/modes/track/>
- Licencia Ultralytics: <https://www.ultralytics.com/es/license>
