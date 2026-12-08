import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { adminEntryPath, createEntry, deleteEntry, updateEntry } from '../api/admin.js'
import { ApiError, getJson } from '../api/client.js'
import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import { useGameCategory } from '../api/useGameCategory.js'
import {
  dataErrorText, defaultImagePath, EMPTY_ENTRY_VALUES, entryFormErrors, entryRequestBody, entryToValues,
  formatData, IMAGE_PATTERN, NAME_MAX, SHORT_NAME_MAX, SLUG_MAX,
} from '../adminRules.js'
import { toSentence } from '../authRules.js'
import EntryImage from '../components/EntryImage.jsx'
import FormField from '../components/FormField.jsx'
import { FormMessage, FormNotice } from '../components/FormMessage.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { formErrorState } from '../formErrors.js'
import NotFoundPage from './NotFoundPage.jsx'
import './AdminPage.css'

// Formulaire admin d'une fiche, en création (/new) ou en modification (/edit).
// Le même pour toutes les catégories : le contenu propre à chacune (data) est écrit en JSON.
function AdminEntryPage({ mode }) {
  const { game: gameSlug, category: categorySlug, slug } = useParams()
  const { game, category, loading, error, notFound } = useGameCategory(gameSlug, categorySlug)

  if (notFound) return <NotFoundPage />
  if (loading) return <p className="status-message loading-space">Loading…</p>
  if (error) return <p className="status-message">Could not load this page. Please try again later.</p>

  // key : changer de fiche recrée le formulaire
  return mode === 'create'
    ? <CreateEntry key={`${game.slug}/${category.slug}`} game={game} category={category} />
    : <EditEntry key={`${game.slug}/${category.slug}/${slug}`} game={game} category={category} slug={slug} />
}

function AdminEntryHeader({ game, category, title }) {
  return (
    <>
      <title>{`Admin - ${title} - ${game.name} - Gamebase`}</title>
      <TopBar crumbs={[
        { label: 'Gamebase', to: '/' },
        { label: 'Admin', to: '/admin' },
        { label: category.name, to: `/admin/${game.slug}/${category.slug}` },
        { label: title },
      ]} />
      <PageHero eyebrow={`Admin · ${game.name} · ${category.name}`} title={title} banner={game.banner} />
    </>
  )
}

// ----- Création -----

function CreateEntry({ game, category }) {
  const navigate = useNavigate()
  const itemName = category.itemName ?? category.name.toLowerCase()

  // Puis page de modification de la nouvelle fiche ; replace : « Retour » ramène à la liste
  async function save(body) {
    const created = await createEntry(game.slug, category.slug, body)
    navigate(`/admin/${game.slug}/${category.slug}/${created.slug}/edit`,
      { replace: true, state: { notice: 'Entry created.' } })
  }

  return (
    <>
      <AdminEntryHeader game={game} category={category} title={`New ${itemName}`} />
      <div className="page-content page-content--compact">
        <section className="section" aria-label="Entry">
          <EntryForm game={game} category={category} isNew initialValues={EMPTY_ENTRY_VALUES}
            onSave={save} submitLabel="Create entry" />
        </section>
      </div>
    </>
  )
}

// ----- Modification -----

// Après un 409, changer la key recharge la fiche avec sa nouvelle version
function EditEntry({ game, category, slug }) {
  const [reloads, setReloads] = useState(0)
  return (
    <EditEntryContent key={reloads} game={game} category={category} slug={slug}
      reloaded={reloads > 0} onReload={() => setReloads(reloads + 1)} />
  )
}

function EditEntryContent({ game, category, slug, reloaded, onReload }) {
  const navigate = useNavigate()
  const { data: entry, error, loading } = useApiData(adminEntryPath(game.slug, category.slug, slug))
  // message laissé par la création
  const state = useLocation().state
  const notice = !reloaded && typeof state?.notice === 'string' ? state.notice : null

  if (error?.status === 404) return <NotFoundPage />
  if (loading) return <p className="status-message loading-space">Loading…</p>
  if (error) return <p className="status-message">Could not load this entry. Please try again later.</p>

  // le back renvoie la fiche avec sa nouvelle version
  function save(body) {
    return updateEntry(game.slug, category.slug, slug, body)
  }

  function goToList(name) {
    navigate(`/admin/${game.slug}/${category.slug}`, { replace: true, state: { notice: `${name} was deleted.` } })
  }

  return (
    <>
      <AdminEntryHeader game={game} category={category} title={entry.name} />
      <div className="page-content page-content--compact">
        <section className="section" aria-label="Entry">
          <EntryForm game={game} category={category} initialValues={entryToValues(entry)}
            initialVersion={entry.version} initialNotice={notice} onSave={save} onReload={onReload}
            submitLabel="Save changes" />
        </section>

        <section className="section" aria-label="Delete entry">
          <SectionHeading title="Delete entry" />
          <DeleteEntry game={game} category={category} entry={entry} onDeleted={goToList} />
        </section>
      </div>
    </>
  )
}

// ----- Le formulaire commun -----

// onSave renvoie la fiche enregistrée en modification, et change de page en création.
// initialVersion : pour le verrou optimiste ; onReload : après un conflit 409.
function EntryForm({ game, category, isNew = false, initialValues, initialVersion, initialNotice = null,
  onSave, onReload, submitLabel }) {
  const [values, setValues] = useState(initialValues)
  const [version, setVersion] = useState(initialVersion)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [notice, setNotice] = useState(initialNotice)
  // la fiche a changé depuis l'ouverture du formulaire
  const [conflict, setConflict] = useState(false)
  const [sending, setSending] = useState(false)

  function update(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  // le chemin de l'image suit le slug, sauf si l'admin en a écrit un autre
  function updateSlug(event) {
    const slug = event.target.value
    const followsSlug = values.image === '' || values.image === defaultImagePath(game.slug, category.slug, values.slug)
    setValues({
      ...values,
      slug,
      image: followsSlug ? (slug && defaultImagePath(game.slug, category.slug, slug)) : values.image,
    })
  }

  function copyData(data, fromName) {
    setValues({ ...values, data: formatData(data) })
    setErrors({ ...errors, data: undefined })
    setNotice(`Data copied from ${fromName}. Change the values before saving.`)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = entryFormErrors(values, isNew)
    setErrors(found)
    setMessage(null)
    setNotice(null)
    setConflict(false)
    // rien n'est envoyé
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      const saved = await onSave(entryRequestBody(values, { isNew, version }))
      // on reprend la nouvelle version, sinon le 2e enregistrement serait un faux conflit
      if (saved) {
        setValues(entryToValues(saved))
        setVersion(saved.version)
        setNotice('Changes saved.')
      }
    } catch (error) {
      // 400 : sous chaque champ ; 409 en création : slug pris ; 409 en modification : bouton « Reload »
      const state = formErrorState(error, isNew ? 'slug' : undefined)
      setErrors(state.errors)
      setMessage(state.message)
      setConflict(!isNew && error instanceof ApiError && error.status === 409)
    } finally {
      setSending(false)
    }
  }

  const fieldError = (name) => errors[name] && toSentence(errors[name])
  // la liste si la catégorie n'a pas de fiches détaillées
  const publicPath = category.hasDetails
    ? `/${game.slug}/${category.slug}/${values.slug}`
    : `/${game.slug}/${category.slug}`
  // un texte quelconque n'est jamais mis dans src
  const image = values.image.trim()
  const previewSrc = IMAGE_PATTERN.test(image) ? image : null

  return (
    <form className="form admin-form" onSubmit={handleSubmit} noValidate>
      <FormNotice notice={notice} />
      <FormMessage message={message} />
      {conflict && (
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={onReload}>Reload entry (discards your changes)</button>
        </div>
      )}

      <div className="admin-form__fields">
        {/* clé dans les deux bases et nom des images : fixé à la création */}
        {isNew && (
          <FormField id="entry-slug" label="Slug" name="slug" value={values.slug} onChange={updateSlug}
            maxLength={SLUG_MAX} placeholder="bloodbath" autoComplete="off" spellCheck={false}
            help="Lowercase letters, digits and hyphens. It cannot be changed later." error={fieldError('slug')} />
        )}
        <FormField id="entry-name" label="Name" name="name" value={values.name} onChange={update}
          maxLength={NAME_MAX} autoComplete="off" error={fieldError('name')} />
        <FormField id="entry-short-name" label="Short name" name="shortName" value={values.shortName}
          onChange={update} maxLength={SHORT_NAME_MAX} autoComplete="off"
          help="Optional, shown on the cards." error={fieldError('shortName')} />
        <FormField id="entry-rarity" label="Rarity" name="rarity" type="number" min="1" step="1"
          value={values.rarity} onChange={update} help="Optional (stars)." error={fieldError('rarity')} />
        <FormField id="entry-release-date" label="Release date" name="releaseDate" type="date"
          value={values.releaseDate} onChange={update} help="Optional." error={fieldError('releaseDate')} />
      </div>

      <div className="admin-form__image">
        <FormField id="entry-image" label="Image" name="image" value={values.image} onChange={update}
          autoComplete="off" spellCheck={false} placeholder={defaultImagePath(game.slug, category.slug, 'slug')}
          help="Path of an image already in the site (frontend/public/images, then npm run images)."
          error={fieldError('image')} />
        {/* key : un nouveau chemin oublie l'échec précédent. Fichier absent : le logo estompé le signale. */}
        <div className="admin-form__preview">
          <EntryImage key={previewSrc ?? ''} src={previewSrc} alt="Image preview" />
        </div>
      </div>

      {isNew && <CopyStructure game={game} category={category} onCopy={copyData} />}

      {/* on reprend les classes de FormField, plus la police à chasse fixe */}
      <FormField id="entry-data" label="Data (JSON)" name="data" multiline rows={22}
        className="form-field__input form-field__input--multiline admin-form__json"
        value={values.data} onChange={update} spellCheck={false} autoCapitalize="off" autoCorrect="off"
        help="The details of the entry, as a JSON object. Keys: letters, digits, '_' and '-' only. Use {} for none."
        error={errors.data && dataErrorText(errors.data)} />

      <div className="btn-row">
        <button type="submit" className="btn-accent form-submit admin-form__submit" disabled={sending}>
          {submitLabel}
        </button>
        <Link to={`/admin/${game.slug}/${category.slug}`} className="btn btn-ghost">Back to the list</Link>
        {/* pour vérifier tout de suite l'affichage */}
        {!isNew && (
          <Link to={publicPath} className="btn btn-ghost">{category.hasDetails ? 'View entry' : 'View list'}</Link>
        )}
      </div>
    </form>
  )
}

// Remplit data avec le contenu d'une autre fiche : l'admin part d'une forme correcte.
function CopyStructure({ game, category, onCopy }) {
  const { data: entries } = useApiData(entriesPath(game.slug, category.slug))
  const [source, setSource] = useState('')
  const [copying, setCopying] = useState(false)
  const [error, setError] = useState(null)

  if (!entries || entries.length === 0) return null

  async function copy() {
    setCopying(true)
    setError(null)
    try {
      // la liste ne contient qu'une partie de data
      const entry = await getJson(adminEntryPath(game.slug, category.slug, source))
      onCopy(entry.data ?? {}, entry.name)
    } catch {
      setError('Could not copy this entry. Please try again.')
    } finally {
      setCopying(false)
    }
  }

  return (
    <div className="admin-form__copy">
      <div className="form-field">
        <div className="form-field__head">
          <label htmlFor="entry-copy" className="form-field__label">Copy structure from…</label>
        </div>
        <select id="entry-copy" className="form-field__input admin-form__select" value={source}
          onChange={(event) => setSource(event.target.value)}
          aria-describedby={error ? 'entry-copy-error' : undefined}>
          <option value="">Choose an entry</option>
          {entries.map((entry) => <option key={entry.slug} value={entry.slug}>{entry.name}</option>)}
        </select>
        {error && <p id="entry-copy-error" className="form-field__error">{error}</p>}
      </div>
      <button type="button" className="btn btn-ghost" onClick={copy} disabled={!source || copying}>
        Copy data
      </button>
    </div>
  )
}

// ----- Suppression -----

// En deux temps, avec un rappel de ce qui sera perdu.
function DeleteEntry({ game, category, entry, onDeleted }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)
  // le focus y revient après « Cancel »
  const toggleButton = useRef(null)

  function close() {
    setOpen(false)
    setMessage(null)
    toggleButton.current.focus()
  }

  async function handleDelete() {
    setSending(true)
    setMessage(null)
    try {
      await deleteEntry(game.slug, category.slug, entry.slug)
      onDeleted(entry.name)
    } catch (error) {
      setMessage(formErrorState(error).message)
      setSending(false)
    }
  }

  return (
    <div className="admin-delete">
      <p className="admin-delete__text">
        This permanently deletes the entry and its data. It cannot be undone.
      </p>
      <button type="button" ref={toggleButton} className="btn btn-danger"
        aria-expanded={open} aria-controls="delete-entry-confirm"
        onClick={() => (open ? close() : setOpen(true))}>
        Delete this entry
      </button>

      {open && (
        <div id="delete-entry-confirm" className="admin-delete">
          <FormMessage message={message} />
          <p className="admin-delete__text">
            <strong>{entry.name}</strong> will also be removed from every user&apos;s favorites and from the tier lists.
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={sending}>
              Delete permanently
            </button>
            {/* Focus sur « Cancel » : deux Entrée de suite ne suppriment rien */}
            <button type="button" className="btn btn-ghost" onClick={close} disabled={sending} autoFocus>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminEntryPage
