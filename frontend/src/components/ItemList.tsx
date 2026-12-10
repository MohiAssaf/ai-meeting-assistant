import Icon from './Icon'

interface ItemListProps {
  items: string[]
  emptyMessage: string
  variant?: 'bullet' | 'check' | 'chips'
}

function ItemList({ items, emptyMessage, variant = 'bullet' }: ItemListProps) {
  const visibleItems = items.map((item) => item.trim()).filter((item) => item !== '')

  if (visibleItems.length === 0) {
    return <p className="muted">{emptyMessage}</p>
  }

  return (
    <ul className={`item-list is-${variant}`}>
      {visibleItems.map((item, index) => (
        // Items never reorder, so the index is a safe key.
        <li key={index}>
          {variant === 'check' && (
            <span className="item-mark">
              <Icon name="check" size={14} />
            </span>
          )}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export default ItemList
