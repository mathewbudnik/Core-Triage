import sys, json, cv2, mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

video, model, out = sys.argv[1], sys.argv[2], sys.argv[3]
t0, t1 = float(sys.argv[4]), float(sys.argv[5])
opts = vision.PoseLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=model),
    running_mode=vision.RunningMode.VIDEO, num_poses=1,
    min_pose_detection_confidence=0.7, min_pose_presence_confidence=0.6,
    min_tracking_confidence=0.6)
lm = vision.PoseLandmarker.create_from_options(opts)
cap = cv2.VideoCapture(video)
fps = cap.get(cv2.CAP_PROP_FPS)
frames = []
i = 0
while True:
    ok, img = cap.read()
    if not ok: break
    t = i / fps; i += 1
    if t < t0: continue
    if t > t1: break
    if i == int(t0 * fps) + 2: print('shape', img.shape, file=sys.stderr)
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    r = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), int(t * 1000))
    rec = {'t': round(t * 1000)}
    if r.pose_landmarks:
        rec['lm'] = [[round(p.x, 4), round(p.y, 4), round(p.z, 4), round(p.visibility, 3)] for p in r.pose_landmarks[0]]
        rec['w'] = [[round(p.x, 4), round(p.y, 4), round(p.z, 4)] for p in r.pose_world_landmarks[0]]
    frames.append(rec)
json.dump(frames, open(out, 'w'))
print('frames', len(frames), 'detected', sum('lm' in f for f in frames), file=sys.stderr)
