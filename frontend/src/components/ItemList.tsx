interface ItemListProps {
  items: string[]
  // Shown when the list is empty, e.g. "No tasks identified."
  emptyMessage: string
}

function ItemList({ items, emptyMessage }: ItemListProps) {
  const visibleItems = items.map((item) => item.trim()).filter((item) => item !== '')

  if (visibleItems.length === 0) {
    return <p className="muted">{emptyMessage}</p>
  }

  return (
    <ul className="item-list">
      {visibleItems.map((item, index) => (
        // Items are plain strings that may repeat and never reorder, so the index is a safe key.
        <li key={index}>{item}</li>
      ))}
    </ul>
  )
}

export default ItemList
