# pictures -> public/sebha: dhab.webp (gold sprites), zjaj.webp (glass skin), charraba.webp (tassel). Colours stay as rendered (sRGB), alpha straight.
import sys; from sheet import *
D = sys.argv[1]; os.makedirs(D, exist_ok=True)
def rgba(a): al = np.clip(a[..., 3:4], 0, 1); return np.dstack([(srgb(a[..., :3]/np.maximum(al, 1e-4))*255).round().astype(np.uint8), (al*255).round().astype(np.uint8)])
A = np.zeros((1024, 1024, 4), np.float32)
for i in range(8): A[256*(i//4):256*(i//4)+256, 256*(i % 4):256*(i % 4)+256] = rd(f'cap{i}'); A[512:640, 128*i:128*i+128] = rd(f'spacer{i}')
A[640:768, :128] = rd('pearl_gold'); A[640:768, 128:256] = rd('pearl_jade'); w = lambda n, x, q: (cv2.imwrite(D+n, x, [cv2.IMWRITE_WEBP_QUALITY, q]), print(n, x.shape, os.path.getsize(D+n)))
w('dhab.webp', rgba(A[:768]), 92); g = rd('glass')[..., :3]; w('zjaj.webp', (srgb(g)*255).round().astype(np.uint8), 88)
t = rd('tail'); t = cv2.resize(t, (640, 960), interpolation=cv2.INTER_AREA); k = np.clip((t[..., 1:2]*1.35-t[..., 2:3])*30, 0, 1); t[..., :3] *= 1-k+k*np.array([.62, .82, .16], np.float32)*(.55+2.6*t[..., 1:2])  # deeper silk
w('charraba.webp', rgba(t), 88); cv2.imwrite(O+'t.png', on(t, (.02, .09, .05)))
