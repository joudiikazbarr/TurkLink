# JN-78 --- Test Product Comparison

## Test Summary

-   **Task:** JN-78 --- Test Product Comparison
-   **Parent story (reference only):** JN-72 --- Compare Products
-   **Scope:** Test only the assigned child task, JN-78. JN-72 is used
    solely as the source of acceptance criteria; the parent story is not
    being implemented.
-   **Overall result:** **Partially Verified --- Definition of Done not
    met**
-   **Test roles:** Importer and Exporter

## Reference Acceptance Criteria

The parent story JN-72 defines the following criteria, used only as the
testing baseline:

1.  An Importer can select multiple products for comparison.
2.  Products from different Exporters and categories can be compared.
3.  Agreed product information is displayed.
4.  An Importer can remove products from comparison.

## Test Results

  ---------------------------------------------------------------------------------
  ID             Scenario       Expected result Actual result /      Status
                                                evidence             
  -------------- -------------- --------------- -------------------- --------------
  TC-01          Select         Importer can    Two products were    **Passed**
                 multiple       select more     selected and         
                 products       than one        appeared together on 
                                product for     the Compare Products 
                                comparison.     page.                

  TC-02          Compare        Products from   Products from        **Partially
                 products       different       different categories Verified**
                 across         categories and  appeared together.   
                 categories /   exporters can   However, the         
                 exporters      be compared.    Exporter and         
                                                Exporter country     
                                                rows were blank in   
                                                the comparison view, 
                                                so comparison across 
                                                different exporters  
                                                could not be fully   
                                                confirmed.           

  TC-03          Display        The comparison  The comparison page  **Passed**
                 product        view displays   displayed product    
                 information    the agreed      images, names,       
                                product         categories, prices,  
                                information.    available            
                                                quantities, and      
                                                availability.        

  TC-04          Remove a       Importer can    After removing one   **Passed**
                 product from   remove a        product, the         
                 comparison     selected        comparison selection 
                                product.        count decreased from 
                                                2 to 1.              

  TC-05          Persistence    Selected        The selected items   **Failed**
                 after refresh  comparison      disappeared after    
                                items remain    the page was         
                                available after refreshed and the    
                                refreshing the  application returned 
                                page /          to the home page.    
                                reopening the                        
                                comparison.                          

  TC-06          Access         Comparison      The Exporter account **Passed**
                 restriction    functionality   showed its own       
                 for Exporter   is restricted   product-management   
                                to the Importer view; the Importer   
                                role.           comparison           
                                                selection/action was 
                                                not available there. 
  ---------------------------------------------------------------------------------

## Issues Observed

### BUG-01 --- Comparison selection is not preserved after refresh

-   **Area:** Product Comparison / Persistence
-   **Steps:** Select products for comparison, then refresh the browser
    page.
-   **Expected:** The selected products remain available in the
    comparison list.
-   **Actual:** The selection disappears after refresh, and the
    application returns to the home page.
-   **Result:** Failed

### Observation --- Exporter details are blank in comparison view

-   **Area:** Product Comparison
-   **Expected:** Exporter details should be displayed where required by
    the comparison criteria.
-   **Actual:** The Exporter and Exporter country rows appeared blank in
    the observed comparison screen.
-   **Result:** Different-category comparison was demonstrated, but
    comparison across different exporters remains unverified.

## Final Conclusion

JN-78 is **Partially Verified**. Multiple-product selection, display of
the visible product details, removal of a selected product, and the
observed Importer/Exporter access restriction passed. Persistence after
refresh failed, and comparison across different exporters could not be
fully verified because the exporter fields were blank.

**Definition of Done is not met** because persistence has not been
verified successfully and one comparison condition remains partially
verified.

## Scope Note

This report records testing for **JN-78 only**. The parent story
**JN-72** was consulted only for its acceptance criteria and was not
treated as work assigned for implementation.
