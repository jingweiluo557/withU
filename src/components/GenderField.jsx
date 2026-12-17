export function GenderField({value}) {
  return <fieldset className="gender-field"><legend>性别</legend>
    <div>{[['female','女生'],['male','男生']].map(([id,label])=>
      <label key={id}><input type="radio" name="gender" value={id} required defaultChecked={value===id}/>
        <span>{label}</span></label>)}</div>
  </fieldset>
}
