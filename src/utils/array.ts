export function filterUniqueObjects<T extends object>(array: T[], prop: keyof T): T[] {
  const uniqueProps: T[(keyof T)][] = [];
  const uniqueArray = array.filter(item => {
    if (uniqueProps.includes(item[prop])) return false;
      uniqueProps.push(item[prop]);
      return true;
    
  });
  return uniqueArray;
}
