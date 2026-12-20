import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ActivityIndicator, Icon, Text, useTheme } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CapsuleAppbar } from '../../components/common/CapsuleAppbar'
import { QrCode } from '../../components/common/QrCode'
import Button from '../../components/common/SourceButton'
import { qrCodeLayout } from '../../hooks/ui/useResponsiveLayout'

import type { QrLoginState } from './qr-login-state'

/** 复用原版扫码页结构与样式，使用宿主导航、标准请求和独立账号存储。 */
export function QrCodeLoginScreen({
	state,
	onBack,
	onRefresh,
	onOpenLink,
}: {
	state: QrLoginState
	onBack: () => void
	onRefresh: () => void
	onOpenLink: () => void
}) {
	const { colors } = useTheme()
	const insets = useSafeAreaInsets()
	const [viewport, setViewport] = useState({ width: 0, height: 0 })
	const { compact, short, qrSize } = qrCodeLayout(viewport)
	const { status, statusText, qrcodeUrl } = state

	const getDotColor = () => {
		switch (status) {
			case 'generating':
				return colors.primary
			case 'polling':
				return statusText.includes('确认') ? '#4CAF50' : '#FFB300'
			case 'success':
				return '#4CAF50'
			case 'expired':
			case 'error':
				return colors.error
			default:
				return colors.outline
		}
	}

	return (
		<View style={[styles.container, { backgroundColor: colors.background }]}>
			<CapsuleAppbar
				title='扫码登录 Bilibili'
				onBack={onBack}
			/>
			<ScrollView
				style={styles.container}
				onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout)}
				contentContainerStyle={[
					styles.content,
					compact && styles.compactContent,
					{ paddingBottom: insets.bottom + (compact ? 8 : 16) },
				]}
			>
				{!compact && (
					<View style={styles.brandHeader}>
						<Icon
							source='television-play'
							size={48}
						/>
						<Text
							variant='headlineSmall'
							style={styles.brandTitle}
						>
							Bilibili 扫码登录
						</Text>
					</View>
				)}

				<View
					style={[
						styles.card,
						compact && { padding: short ? 8 : 12, gap: short ? 8 : 12 },
						{
							backgroundColor: colors.elevation.level1,
							borderColor: colors.outlineVariant,
						},
					]}
				>
					<View style={styles.statusRow}>
						<View
							style={[styles.statusDot, { backgroundColor: getDotColor() }]}
						/>
						<Text
							variant='titleMedium'
							style={[styles.statusText, { color: colors.onSurface }]}
						>
							{statusText}
						</Text>
					</View>

					<View
						style={[
							styles.qrcodeWrapper,
							{ width: qrSize + 20, height: qrSize + 20 },
						]}
					>
						{qrcodeUrl ? (
							<Pressable
								onPress={onOpenLink}
								style={styles.qrcodePressable}
							>
								<QrCode
									value={qrcodeUrl}
									size={qrSize}
								/>
							</Pressable>
						) : (
							<View style={styles.qrcodePlaceholder}>
								<ActivityIndicator
									size='large'
									color={colors.primary}
								/>
							</View>
						)}

						{(status === 'expired' || status === 'error') && (
							<View
								style={[
									styles.overlay,
									{ backgroundColor: 'rgba(0,0,0,0.75)' },
								]}
							>
								<Icon
									source='alert-circle-outline'
									size={compact ? 32 : 48}
								/>
								<Text
									variant='titleMedium'
									style={styles.overlayText}
								>
									{status === 'expired' ? '二维码已失效' : '获取失败'}
								</Text>
								<Button
									testID='qrcode-refresh'
									mode='contained'
									onPress={onRefresh}
									style={styles.refreshButton}
								>
									刷新二维码
								</Button>
							</View>
						)}
					</View>
				</View>

				{qrcodeUrl && (status === 'polling' || status === 'success') ? (
					<View style={styles.brandButton}>
						<Button
							mode='contained'
							onPress={onOpenLink}
							style={{ width: '100%' }}
							contentStyle={styles.brandButtonContent}
							labelStyle={styles.brandButtonLabel}
							icon='open-in-new'
							testID='qrcode-open-client'
						>
							在 Bilibili 客户端打开
						</Button>
					</View>
				) : null}

				<Text
					variant='bodyMedium'
					style={[styles.hintText, { color: colors.onSurfaceVariant }]}
				>
					请使用 Bilibili 客户端扫描上方二维码。
					{'\n'}
					若处于同一台设备，可点击按钮直接跳转 B 站进行确认。
				</Text>
			</ScrollView>
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	content: {
		flexGrow: 1,
		paddingTop: 16,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 24,
		gap: 24,
	},
	compactContent: { gap: 12, paddingTop: 8 },
	brandHeader: {
		alignItems: 'center',
		gap: 10,
		marginBottom: 8,
	},
	brandTitle: {
		fontWeight: 'bold',
	},
	card: {
		borderRadius: 24,
		padding: 24,
		borderWidth: 1,
		alignItems: 'center',
		gap: 20,
		elevation: 2,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.05,
		shadowRadius: 12,
		width: '100%',
		maxWidth: 320,
	},
	statusRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	statusDot: {
		width: 10,
		height: 10,
		borderRadius: 5,
	},
	statusText: {
		flexShrink: 1,
		fontWeight: 'bold',
	},
	qrcodeWrapper: {
		borderRadius: 16,
		overflow: 'hidden',
		backgroundColor: '#fff',
		alignItems: 'center',
		justifyContent: 'center',
		position: 'relative',
		borderWidth: 1,
		borderColor: 'rgba(0,0,0,0.05)',
	},
	qrcodePressable: {
		padding: 10,
	},
	qrcodePlaceholder: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	overlay: {
		...StyleSheet.absoluteFill,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		padding: 16,
	},
	overlayText: {
		color: '#fff',
		fontWeight: 'bold',
	},
	refreshButton: {
		borderRadius: 20,
	},
	brandButton: {
		width: '100%',
		maxWidth: 280,
	},
	brandButtonContent: {
		height: 48,
	},
	brandButtonLabel: {
		color: '#fff',
		fontWeight: 'bold',
	},
	hintText: {
		textAlign: 'center',
		lineHeight: 20,
	},
})
