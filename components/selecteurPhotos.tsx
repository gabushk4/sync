import { Ref, useImperativeHandle, useState } from 'react'
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useTranslation } from 'react-i18next'
import Icon from '@react-native-vector-icons/ionicons'

import Spinner from '@/components/spinner'
import { usePalette } from '@/contextes/contextePalette'
import catcher from '@/functions/catcher'

/** A photo picked from the library, waiting to be sent */
export type PhotoAEnvoyer = {
    uri: string,
    mimeType?: string,
    nomFichier?: string,
    /** the photo's id: the same photo, whatever copy was made of it */
    cle?: string,
}

/** What the screen can do with the picker: open it from its own button */
export type SelecteurPhotosRef = { ouvrir: () => void }

type Props = {
    photos: PhotoAEnvoyer[]
    onChange: (photos: PhotoAEnvoyer[]) => void
    /** most photos at once */
    max: number
    /** while sending: nothing can be added or removed */
    desactive?: boolean
    /** new photos being made ready (the screen waits before sending) */
    onPreparation?: (enCours: boolean) => void
    ref?: Ref<SelecteurPhotosRef>
}

/** Longest side of a photo sent (the server shrinks it anyway) */
const COTE_MAX = 2048

/**
 * The identity of a picked photo: the picker's asset id when it has one, else its uri
 * (each pick gives a new copy, but the uri identifies it within a session).
 */
const clePhoto = (a: ImagePicker.ImagePickerAsset) => a.assetId ?? a.uri

/**
 * A photo picked with the system picker, made ready to send: the file itself (downloaded
 * from iCloud if needed), as a JPEG at quality 0.7 (an iPhone photo is a HEIC the server
 * can't read).
 */
async function preparerPhoto(asset: ImagePicker.ImagePickerAsset): Promise<PhotoAEnvoyer> {
    const contexte = ImageManipulator.manipulate(asset.uri)
    const cote = Math.max(asset.width, asset.height)
    if (cote > COTE_MAX) {
        contexte.resize(asset.width >= asset.height ? { width: COTE_MAX } : { height: COTE_MAX })
    }
    const image = await contexte.renderAsync()
    const resultat = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 })
    const nom = (asset.fileName || 'photo').replace(/\.[^.]+$/, '')
    return { uri: resultat.uri, mimeType: 'image/jpeg', nomFichier: `${nom}.jpg`, cle: clePhoto(asset) }
}

/**
 * The app's way to add photos, the same everywhere (messages, event album...): the system's
 * photo picker (`ImagePicker.launchImageLibraryAsync` — Photo Picker on Android, PHPicker on
 * iOS: no media permission needed), several at a time, up to `max`; the picked photos are
 * made ready (ImageManipulator: JPEG, quality 0.7, longest side 2048) before being added.
 * A photo already picked is never added twice.
 *
 * @example
 * const selecteur = useRef<SelecteurPhotosRef>(null)
 * <SelecteurPhotos ref={selecteur} photos={photos} onChange={setPhotos} max={10} />
 * <Button onPress={() => selecteur.current?.ouvrir()} />
 */
export default function SelecteurPhotos({ photos, onChange, max, desactive = false, onPreparation, ref }: Props) {
    const { colors } = usePalette()
    const { t } = useTranslation('inbox')
    const [preparation, setPreparation] = useState(false)

    const changerPreparation = (enCours: boolean) => {
        setPreparation(enCours)
        onPreparation?.(enCours)
    }

    const preparerEtAjouter = async (assets: ImagePicker.ImagePickerAsset[]) => {
        changerPreparation(true)
        try {
            const dejaLa = new Set(photos.map((p) => p.cle ?? p.uri))
            const nouvelles: PhotoAEnvoyer[] = []
            for (const asset of assets) {
                const cle = clePhoto(asset)
                if (dejaLa.has(cle)) continue
                dejaLa.add(cle)
                nouvelles.push(await preparerPhoto(asset))
            }
            if (nouvelles.length > 0) onChange([...photos, ...nouvelles].slice(0, max))
        } catch (error) {
            catcher(error, t('gallery.prepareFailed'))
        } finally {
            changerPreparation(false)
        }
    }

    const ouvrir = async () => {
        const place = max - photos.length
        if (desactive || preparation || place <= 0) return
        const resultat = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.7,
            allowsMultipleSelection: true,
            selectionLimit: place,
            orderedSelection: true,
        })
        if (resultat.canceled || !resultat.assets?.length) return
        await preparerEtAjouter(resultat.assets)
    }
    useImperativeHandle(ref, () => ({ ouvrir }))

    const retirer = (uri: string) => onChange(photos.filter((p) => p.uri !== uri))

    return (
        <>
            {(photos.length > 0 || preparation) && (
                <View style={s.rangee}>
                    {!desactive && (
                        <TouchableOpacity
                            onPress={() => ouvrir()}
                            disabled={preparation}
                            accessibilityRole="button"
                            accessibilityLabel={t('photo.add')}
                            accessibilityState={{ busy: preparation }}
                            style={[s.miniature, s.ajouter, { borderColor: colors.border }]}
                        >
                            {preparation
                                ? <Spinner size={22} color={colors.muted} />
                                : <Icon name="add" size={26} color={colors.muted} />}
                        </TouchableOpacity>
                    )}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        style={s.defilement}
                        contentContainerStyle={s.bande}
                    >
                        {photos.map((p) => (
                            <View key={p.uri} style={[s.miniature, { borderColor: colors.border, opacity: desactive ? 0.6 : 1 }]}>
                                <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                                {!desactive && (
                                    <TouchableOpacity
                                        onPress={() => retirer(p.uri)}
                                        hitSlop={8}
                                        accessibilityRole="button"
                                        accessibilityLabel={t('photo.remove')}
                                        style={s.retirer}
                                    >
                                        <Icon name="close" size={14} color="white" />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}
        </>
    )
}

const s = StyleSheet.create({
    rangee: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingTop: 2 },
    defilement: { flex: 1 },
    bande: { gap: 8 },
    miniature: {
        width: 64,
        height: 64,
        borderRadius: 10,
        borderWidth: 1,
        overflow: 'hidden',
    },
    ajouter: { alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' },
    retirer: {
        position: 'absolute',
        top: 3,
        right: 3,
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
})
