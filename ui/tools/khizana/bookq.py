from scene import *; from modelq import *
def qbook_three():
    """matrix in three axes: book geometry (spine +z, width along -z, height y, thickness x) -> standing in the niche, cover to the viewer"""
    sx, sy, sz = BOOK['s'][2], BOOK['s'][1], BOOK['s'][0]
    # local: x thickness, y height, z width with the spine at +z. rotate +90 about y: z -> x (spine on the right), x -> -z ; the -x board looks at the viewer
    return Matrix.Translation(BOOK['at']) @ Matrix.Rotation(-BOOK['lean'], 4, 'X') @ Matrix.Translation((.33, 0, -.31/2*sx)) @ Matrix.Rotation(pi/2, 4, 'Y') @ Matrix.Diagonal((sx, sy, sz, 1))
AX = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three -> blender
def qbook_matrix(): return AX @ qbook_three() @ AX.inverted()
