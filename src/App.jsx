import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_URL = 'https://api.freeapi.app/api/v1/public/meals'

function getIngredients(meal) {
  const ingredients = []

  for (let index = 1; index <= 20; index += 1) {
    const ingredient = meal[`strIngredient${index}`]
    const measure = meal[`strMeasure${index}`]

    if (ingredient && ingredient.trim()) {
      const label = ingredient.trim()
      const amount = measure?.trim()
      ingredients.push(amount ? `${label} · ${amount}` : label)
    }
  }

  return ingredients
}

function App() {
  const [meals, setMeals] = useState([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    fetch(`${API_URL}?page=${page}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`API responded with ${response.status}`)
        }
        return response.json()
      })
      .then((payload) => {
        const wrapper = payload?.data ?? payload
        const mealList = Array.isArray(wrapper)
          ? wrapper
          : Array.isArray(wrapper?.data)
          ? wrapper.data
          : []

        const pageCount =
          typeof payload?.totalPages === 'number'
            ? payload.totalPages
            : typeof wrapper?.totalPages === 'number'
            ? wrapper.totalPages
            : 1

        setMeals(mealList)
        setTotalPages(pageCount)
      })
      .catch((fetchError) => {
        console.error(fetchError)
        if (fetchError.name !== 'AbortError') {
          setError('Could not load meals. Please try again.')
        }
      })
      .finally(() => {
        setLoading(false)
      })

    return () => controller.abort()
  }, [page])

  const filteredMeals = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) {
      return meals
    }

    return meals.filter((meal) => {
      return [meal.strMeal, meal.strCategory, meal.strArea, meal.strTags]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(search))
    })
  }, [meals, query])

  const mealCount = filteredMeals.length
  const pageLabel = `Page ${page} of ${totalPages}`

  return (
    <main className="app-shell">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Meals explorer</span>
          <h1>Browse meals and recipes with clarity.</h1>
          <p>
            Explore the FreeAPI meals endpoint with a simple card layout, filters,
            and meal details that make browsing recipes easy.
          </p>
        </div>

        <aside className="hero-panel">
          <div className="summary-card">
            <span className="summary-label">Current page</span>
            <strong>{pageLabel}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Meals loaded</span>
            <strong>{meals.length}</strong>
          </div>
          <label className="search-group">
            <span>Search meals</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, category, or cuisine"
              aria-label="Search meals"
            />
          </label>
        </aside>
      </section>

      <section className="toolbar">
        <p className="toolbar-copy">
          {loading
            ? 'Loading meals…'
            : error
            ? 'Unable to load meals.'
            : mealCount
            ? `Showing ${mealCount} recipes`
            : 'No meals match the current search.'}
        </p>

        <div className="page-controls">
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
            disabled={loading || page <= 1}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.min(totalPages, currentPage + 1))}
            disabled={loading || page >= totalPages}
          >
            Next
          </button>
        </div>
      </section>

      {error && <div className="status-banner status-error">{error}</div>}

      <section className="meal-grid">
        {loading
          ? Array.from({ length: 6 }).map((_, index) => (
              <article className="meal-card meal-card--loading" key={index}>
                <div className="meal-image shimmer" />
                <div className="meal-card-content">
                  <div className="meal-card-meta shimmer shimmer--short" />
                  <div className="meal-card-title shimmer shimmer--long" />
                  <div className="meal-card-text shimmer shimmer--paragraph" />
                </div>
              </article>
            ))
          : filteredMeals.map((meal) => {
              const tags = meal.strTags
                ? meal.strTags.split(',').map((tag) => tag.trim()).filter(Boolean)
                : []
              const ingredients = getIngredients(meal)

              return (
                <article className="meal-card" key={meal.idMeal}>
                  <div className="meal-image-wrapper">
                    {meal.strMealThumb ? (
                      <img
                        className="meal-image"
                        src={meal.strMealThumb}
                        alt={meal.strMeal}
                      />
                    ) : (
                      <div className="meal-image meal-image--fallback">
                        No image available
                      </div>
                    )}
                  </div>

                  <div className="meal-card-content">
                    <div className="meal-card-meta">
                      <span className="pill">{meal.strCategory || 'Recipe'}</span>
                      <span className="pill">{meal.strArea || 'International'}</span>
                    </div>
                    <h2>{meal.strMeal}</h2>
                    <p>
                      {meal.strInstructions
                        ? meal.strInstructions.split('\r\n')[0]
                        : 'A simple recipe overview available from the API.'}
                    </p>

                    {tags.length ? (
                      <div className="tag-list">
                        {tags.slice(0, 3).map((tag) => (
                          <span className="tag" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {ingredients.length ? (
                      <div className="ingredient-list">
                        <strong>Key ingredients</strong>
                        <ul>
                          {ingredients.slice(0, 5).map((ingredient) => (
                            <li key={ingredient}>{ingredient}</li>
                          ))}
                          {ingredients.length > 5 ? (
                            <li className="ingredient-more">
                              +{ingredients.length - 5} more ingredient
                              {ingredients.length - 5 > 1 ? 's' : ''}
                            </li>
                          ) : null}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </article>
              )
            })}
      </section>
    </main>
  )
}

export default App
