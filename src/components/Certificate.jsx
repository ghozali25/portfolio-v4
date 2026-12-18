import React, { useState, useEffect } from "react"
import { Modal, IconButton, Box, Fade, Backdrop, Zoom, Typography } from "@mui/material"
import CloseIcon from "@mui/icons-material/Close"
import FullscreenIcon from "@mui/icons-material/Fullscreen"

// Background-remove client-side: flood-fill dari tepi gambar melewati
// latar putih + garis border badge, jadi transparan dan menyatu
// dengan latar halaman (tanpa kotak putih ber-border).
// Gagal/CORS -> pakai gambar asli.
const transparentCache = new Map()
function makeTransparent(src) {
	if (!src) return Promise.resolve(src)
	if (transparentCache.has(src)) return transparentCache.get(src)
	const promise = new Promise((resolve) => {
		const img = new Image()
		img.crossOrigin = "anonymous"
		img.onload = () => {
			try {
				const scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight))
				const w = Math.max(1, Math.round(img.naturalWidth * scale))
				const h = Math.max(1, Math.round(img.naturalHeight * scale))
				const canvas = document.createElement("canvas")
				canvas.width = w; canvas.height = h
				const ctx = canvas.getContext("2d", { willReadFrequently: true })
				ctx.drawImage(img, 0, 0, w, h)
				const imageData = ctx.getImageData(0, 0, w, h), d = imageData.data
				const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4]
				const bg = [0, 1, 2].map((c) => corners.reduce((a, i) => a + d[i + c], 0) / 4)
				const bgAlpha = corners.reduce((a, i) => a + d[i + 3], 0) / 4
				if (bgAlpha < 200) return resolve(src) // sudah transparan
				const dist = (i) => Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2])
				const HARD = 42, SOFT = 110
				const seen = new Uint8Array(w * h), stack = []
				const push = (x, y) => {
					const k = y * w + x
					if (x < 0 || y < 0 || x >= w || y >= h || seen[k]) return
					seen[k] = 1
					if (dist(k * 4) < SOFT) stack.push(k)
				}
				for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1) }
				for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y) }
				let removed = 0
				while (stack.length) {
					const k = stack.pop(), i = k * 4, dd = dist(i)
					d[i + 3] = dd <= HARD ? 0 : Math.round(d[i + 3] * (dd - HARD) / (SOFT - HARD))
					removed++
					const x = k % w, y = (k / w) | 0
					push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1)
				}
				if (!removed) return resolve(src)
				ctx.putImageData(imageData, 0, 0)
				resolve(canvas.toDataURL("image/png"))
			} catch { resolve(src) }
		}
		img.onerror = () => resolve(src)
		img.src = src
	})
	transparentCache.set(src, promise)
	return promise
}

const Certificate = ({ ImgSertif, CredentialLink }) => {
	const [open, setOpen] = useState(false)
	const [thumbSrc, setThumbSrc] = useState(ImgSertif)

	useEffect(() => {
		let alive = true
		setThumbSrc(ImgSertif)
		makeTransparent(ImgSertif).then((src) => { if (alive) setThumbSrc(src) })
		return () => { alive = false }
	}, [ImgSertif])

	const handleOpen = () => {
		setOpen(true)
	}

	const handleClose = () => {
		setOpen(false)
	}

	return (
		<Box component="div" sx={{ width: "100%" }}>
			{/* Thumbnail Container */}
			<Box
				className="certificate-card"
				sx={{
					position: "relative",
					overflow: "hidden",
					borderRadius: 2,
					boxShadow: "0 8px 16px rgba(0,0,0,0.1)",
					transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
					"&:hover": {
						transform: "translateY(-5px)",
						boxShadow: "0 12px 24px rgba(0,0,0,0.2)",
						"& .overlay": {
							opacity: 1,
						},
						"& .hover-content": {
							transform: "translate(-50%, -50%)",
							opacity: 1,
						},
						"& .certificate-image": {
							filter: "none",
						},
					},
				}}>
				{/* Certificate Image with Initial Filter */}
				<Box
					className="certificate-media"
					sx={{
						position: "relative",
						height: { xs: 180, sm: 200, md: 220, lg: 240 },
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}>
					<img
						className="certificate-image"
						src={thumbSrc}
						alt="Certificate"
						loading="lazy"
						decoding="async"
						style={{
							width: "100%",
							height: "100%",
							display: "block",
							objectFit: "contain",
							filter: "none",
							opacity: 1,
							transition: "filter 0.3s ease",
						}}
						onClick={handleOpen}
					/>
				</Box>

				{/* Credential Link below thumbnail */}
				{CredentialLink ? (
					<div className="mt-3 relative z-[3] w-full flex justify-center">
						<a
							href={CredentialLink}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
							style={{ textDecoration: 'none', position: 'relative', zIndex: 3 }}
						>
							<span>View Credential</span>
							<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17l9-9"/><path d="M7 7h10v10"/></svg>
						</a>
					</div>
				) : null}

				{/* Hover Overlay */}
				<Box
					className="overlay"
					sx={{
						position: "absolute",
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						opacity: 0,
						transition: "all 0.3s ease",
						cursor: "pointer",
						pointerEvents: 'none',
						zIndex: 2,
					}}
					onClick={handleOpen}>
					{/* Hover Content */}
					<Box
						className="hover-content"
						sx={{
							position: "absolute",
							top: "50%",
							left: "50%",
							transform: "translate(-50%, -60%)",
							opacity: 0,
							transition: "all 0.4s ease",
							textAlign: "center",
							width: "100%",
							color: "white",
						}}>
						<FullscreenIcon
							sx={{
								fontSize: 40,
								mb: 1,
								filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.2))",
							}}
						/>
						<Typography
							variant="h6"
							sx={{
								fontWeight: 600,
								textShadow: "0 2px 4px rgba(0,0,0,0.3)",
							}}>
							View Certificate
						</Typography>
					</Box>
				</Box>
			</Box>

			{/* Modal */}
			<Modal
				open={open}
				onClose={handleClose}
				aria-labelledby="modal-modal-title"
				aria-describedby="modal-modal-description"
				BackdropComponent={Backdrop}
				BackdropProps={{
					timeout: 300,
					sx: {
						backgroundColor: "rgba(0, 0, 0, 0.9)",
						backdropFilter: "blur(5px)",
					},
				}}
				sx={{
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					margin: 0,
					padding: 0,
					"& .MuiBackdrop-root": {
						backgroundColor: "rgba(0, 0, 0, 0.9)",
					},
				}}>
				<Box
					sx={{
						position: "relative",
						width: "auto",
						maxWidth: "90vw",
						maxHeight: "90vh",
						m: 0,
						p: 0,
						outline: "none",
						"&:focus": {
							outline: "none",
						},
					}}>
					{/* Credential link in modal header (top-left) */}
					{CredentialLink ? (
						<a
							href={CredentialLink}
							target="_blank"
							rel="noopener noreferrer"
							className="absolute left-4 top-4 z-[2] inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/20 bg-white/10 text-white text-sm hover:bg-white/20"
							style={{ textDecoration: 'none' }}
						>
							<span>Credential</span>
							<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17l9-9"/><path d="M7 7h10v10"/></svg>
						</a>
					) : null}
					{/* Close Button */}
					<IconButton
						onClick={handleClose}
						sx={{
							position: "absolute",
							right: 16,
							top: 16,
							color: "white",
							bgcolor: "rgba(0,0,0,0.6)",
							zIndex: 1,
							padding: 1,
							"&:hover": {
								bgcolor: "rgba(0,0,0,0.8)",
								transform: "scale(1.1)",
							},
						}}
						size="large">
						<CloseIcon sx={{ fontSize: 24 }} />
					</IconButton>

					{/* Modal Image */}
					<img
						src={ImgSertif}
						alt="Certificate Full View"
						style={{
							display: "block",
							maxWidth: "100%",
							maxHeight: "90vh",
							margin: "0 auto",
							objectFit: "contain",
						}}
					/>
				</Box>
			</Modal>
		</Box>
	)
}

export default Certificate
